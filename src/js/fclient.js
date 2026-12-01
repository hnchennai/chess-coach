/* ---------- Friend challenges (slice FC3): the client for the friend server. Network glue, loaded only inside the Android
   app (scripts/build.sh, as ads.js), so the web version never has it (FC-D4).
   Tech spec section 3, option C: no Firebase JS SDK. Anonymous sign-in over the Auth REST API (signUp once, then the stored
   refresh token), and the callable function "friend" over fetch with the documented protocol: POST { data: { op, ... } },
   answer { result } or { error: { status, message, details } }. No request is made until the player asks for something
   (Challenge, or a challenge link), and a sync never creates an ID (FC-D3). The device store is Friends.read/KEY.
   make() takes everything it uses (config, fetch, storage, clock), so tests/fclient.test.js runs it in Node with a fake fetch. ---------- */
(function (root, factory) {
  var F = typeof module === 'object' && module.exports ? require('./friends.js') : root.Friends;
  var C = factory(F);
  if (typeof module === 'object' && module.exports) module.exports = C; else root.FClient = C;
})(typeof window !== 'undefined' ? window : this, function (Friends) {
  'use strict';
  var EARLY = 60000;       /* refresh an ID token a minute before it expires */
  var SYNC_PAGES = 10;     /* a bound on one sync's paging chain (10 open games and 20 invites a day: a few pages) */
  var TIMEOUT = 20000;     /* a request that takes longer counts as offline */
  /* Auth answers for a refresh token that can never work again: the Auth user is gone. Any other failure keeps the ID. */
  var DEAD = ['TOKEN_EXPIRED', 'USER_NOT_FOUND', 'USER_DISABLED', 'INVALID_REFRESH_TOKEN'];

  function FcError(code, status, details) { var e = new Error(code); e.code = code; e.status = status || null; if (details) e.details = details; return e; }

  /* Real values only: a placeholder (FC-D24, before Suresh gives the Firebase config) never reaches a network */
  function configured(c) {
    if (!c) return false;
    var keys = ['projectId', 'apiKey', 'authBase', 'tokenBase', 'fnBase'];
    return keys.every(function (k) { return typeof c[k] === 'string' && c[k] && !/PLACEHOLDER/i.test(c[k]); });
  }
  function canon(s) { return typeof s === 'string' ? s.toLowerCase().replace(/_/g, '-') : null; }

  function make(o) {
    var cfg = o.config || {}, fetchFn = o.fetch, storage = o.storage, now = o.now || Date.now, ms = o.timeoutMs || TIMEOUT;
    var store = Friends.read(storage.get());
    var id = null; /* { tok, exp }: the ID token lives in memory only */
    var authP = null, syncP = null;
    /* FC6a: bumps when Delete my friend game data starts. A request begun before it (a sync, a move, a refresh, a sign-up) is
       dropped when it answers: nothing of it reaches the store, and nothing more is sent for it (no next page, no retry). */
    var gen = 0;
    /* FC6a fix round 2, fix 1: held between the Delete tap and its commit point (and at a start that finds the confirmed delete
       not yet committed, fix 2): no op goes with the ID but the last sync (o.last), and its token refresh */
    var held = !!store.delGo;

    function save() { try { storage.set(JSON.stringify(store)); } catch (e) {} }

    /* One request with a time limit. Resolves { status, body } (body null when it is not JSON); a network failure or the
       time limit rejects "offline". */
    function req(url, init) {
      return new Promise(function (resolve, reject) {
        var done = false, timer = setTimeout(function () { if (!done) { done = true; reject(FcError('offline')); } }, ms);
        var p;
        try { p = fetchFn(url, init); } catch (e) { p = Promise.reject(e); }
        Promise.resolve(p).then(function (r) {
          return r.json().then(function (b) { return b; }, function () { return null; }).then(function (b) { return { status: r.status, body: b }; });
        }).then(function (x) { if (!done) { done = true; clearTimeout(timer); resolve(x); } },
          function () { if (!done) { done = true; clearTimeout(timer); reject(FcError('offline')); } });
      });
    }

    function keep(tok, rt, expiresIn, uid) {
      var sec = +expiresIn > 0 ? +expiresIn : 3600;
      id = { tok: tok, exp: now() + sec * 1000 };
      store.rt = rt; store.uid = uid; save();
    }
    function forget() { id = null; store.uid = null; store.rt = null; store.since = 0; store.games = {}; save(); }

    function signUp() {
      var g0 = gen;
      return req(cfg.authBase + '/v1/accounts:signUp?key=' + encodeURIComponent(cfg.apiKey), {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ returnSecureToken: true })
      }).then(function (r) {
        var b = r.body;
        if (r.status !== 200 || !b || typeof b.idToken !== 'string' || typeof b.refreshToken !== 'string' || typeof b.localId !== 'string') throw FcError('error');
        if (gen !== g0) return false;
        keep(b.idToken, b.refreshToken, b.expiresIn, b.localId); return true;
      });
    }
    /* resolves true when there is a fresh ID token; false when the refresh token is dead (the store is then cleared) */
    function refresh() {
      var g0 = gen;
      return req(cfg.tokenBase + '/v1/token?key=' + encodeURIComponent(cfg.apiKey), {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(store.rt)
      }).then(function (r) {
        var b = r.body;
        if (gen !== g0) return false; /* FC6a: the ID was deleted meanwhile: never put it back */
        if (r.status === 200 && b && typeof b.id_token === 'string' && typeof b.refresh_token === 'string') {
          keep(b.id_token, b.refresh_token, b.expires_in, typeof b.user_id === 'string' ? b.user_id : store.uid); return true;
        }
        var msg = b && b.error && typeof b.error.message === 'string' ? b.error.message.split(' ')[0].replace(/:$/, '') : '';
        if (r.status === 400 && DEAD.indexOf(msg) > -1) { forget(); return false; }
        throw FcError('error');
      });
    }
    /* A usable ID token. allowSignUp: a player's own action (Challenge, a link); a sync never signs up. */
    function auth(allowSignUp, force) {
      if (!force && id && now() < id.exp - EARLY) return Promise.resolve(true);
      if (authP) return authP;
      /* FC6a fix round 1, fix 1: a refresh in flight at the Delete tap answers false; it must not fall through to a sign-up, and
         this old auth must not clear a newer one when it ends */
      var g0 = gen;
      var mine = authP = (store.rt ? refresh() : Promise.resolve(false)).then(function (ok) {
        if (ok) return true;
        if (!allowSignUp || gen !== g0) return false;
        return signUp();
      });
      mine.then(function () { if (authP === mine) authP = null; }, function () { if (authP === mine) authP = null; });
      return mine;
    }

    function callOnce(data) {
      return req(cfg.fnBase + '/friend', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + id.tok }, body: JSON.stringify({ data: data })
      });
    }
    /* One op. Resolves the result (its games already in the store), or rejects with e.code: a server message code
       ('used', 'full', ...), 'offline', 'config' or 'error'. */
    function op(name, payload, opts) {
      if (!configured(cfg)) return Promise.reject(FcError('config'));
      if (held && !(opts && opts.last)) return Promise.reject(FcError('busy'));
      var allow = !(opts && opts.signUp === false), last = !!(opts && opts.last), data = { op: name };
      Object.keys(payload || {}).forEach(function (k) { data[k] = payload[k]; });
      var t0 = now(), g0 = gen;
      function attempt(retry) {
        return auth(allow, retry).then(function (ok) {
          if (!ok || gen !== g0 || (held && !last)) return { none: true }; /* fix round 3: held after the auth (an op already in flight at the tap) */
          return callOnce(data).then(function (r) {
            var b = r.body;
            if (gen !== g0) return { none: true }; /* FC6a: answered after the delete started: dropped */
            if (r.status === 200 && b && b.result !== undefined) return { result: b.result };
            var err = b && b.error ? b.error : null, st = canon(err && err.status);
            if (st === 'unauthenticated' && !retry) { if (held && !last) return { none: true }; return attempt(true); } /* fix round 3: no refresh and resend in the window */
            var details = err && err.details;
            if (details && details.games) { var sk = store.skew; Friends.apply(store, details.games, null, null); store.skew = sk; save(); }
            throw FcError(err && typeof err.message === 'string' && err.message ? err.message : 'error', st, details);
          });
        });
      }
      return attempt(false).then(function (x) {
        if (x.none) return null;
        var r = x.result;
        if (r && typeof r === 'object') {
          var skew = store.skew;
          Friends.apply(store, r.games, r.now, Math.round((t0 + now()) / 2));
          if (!(typeof r.now === 'number')) store.skew = skew;
          save();
        }
        return r;
      });
    }

    /* Play tab open and App resume (tech spec section 9). Only with an ID; sends only the server's own next. */
    /* o.fresh (FC5, a push said the server changed): a sync already running may have been answered before that change, so one
       more runs after it; fresh asks during one running sync share that follow-up. Without it the running sync is shared. */
    var syncNext = null;
    function sync(o) {
      if (!store.uid || !store.rt) return null;
      var last = !!(o && o.last);
      if (held && !last) return null;
      if (syncP && last) return syncP.then(null, function () {}).then(function () { return sync({ last: true }); }); /* its own, after the running one */
      if (syncP && o && o.fresh) {
        if (!syncNext) syncNext = syncP.then(null, function () {}).then(function () { syncNext = null; return sync(last ? { last: true } : undefined); });
        return syncNext;
      }
      if (syncP) return syncP;
      var pages = 0;
      function page() {
        var since = store.since;
        return op('sync', { since: since }, { signUp: false, last: last }).then(function (r) {
          if (!r) return null;
          if (typeof r.next === 'number' && r.next >= 0) { store.since = r.next; save(); }
          if (r.more && ++pages < SYNC_PAGES && store.since !== since) return page();
          return r;
        });
      }
      var mine = syncP = page();
      syncP.then(function () { if (syncP === mine) syncP = null; }, function () { if (syncP === mine) syncP = null; });
      return syncP;
    }

    /* ---------- FC6a: Delete my friend game data (tech spec section 9 "Settings"). startDelete is the tap: from here no request
       for that ID is sent but deleteMe. Its refresh token waits in the unfinished delete (store.del) until deleteMe answers ok,
       so a retry after the 1-hour ID token has gone can still get a fresh one. ---------- */
    function startDelete() {
      if (!Friends.startDelete(store, now())) return false;
      held = false; gen++; id = null; authP = null; syncP = null; syncNext = null;
      save();
      return true;
    }
    /* One unfinished delete: a fresh ID token from its own refresh token (the store's ID is never touched), then op deleteMe. A
       refresh refused because the Auth user is already gone counts as done (the server side finished, or daily finishes it).
       Resolves once it is done; rejects 'offline' (a network failure: a retry is harmless) or the server's code. */
    function delOne(d) {
      function token() {
        return req(cfg.tokenBase + '/v1/token?key=' + encodeURIComponent(cfg.apiKey), {
          method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(d.rt)
        }).then(function (r) {
          var b = r.body;
          if (r.status === 200 && b && typeof b.id_token === 'string') {
            if (typeof b.refresh_token === 'string' && b.refresh_token) { d.rt = b.refresh_token; save(); }
            return b.id_token;
          }
          var msg = b && b.error && typeof b.error.message === 'string' ? b.error.message.split(' ')[0].replace(/:$/, '') : '';
          if (r.status === 400 && DEAD.indexOf(msg) > -1) return null;
          throw FcError('error');
        });
      }
      function attempt(retry) {
        return token().then(function (tok) {
          if (tok === null) return;
          return req(cfg.fnBase + '/friend', {
            method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ data: { op: 'deleteMe' } })
          }).then(function (r) {
            var b = r.body;
            if (r.status === 200 && b && b.result !== undefined) return;
            var err = b && b.error ? b.error : null, st = canon(err && err.status);
            if (st === 'unauthenticated' && !retry) return attempt(true);
            throw FcError(err && typeof err.message === 'string' && err.message ? err.message : 'error', st);
          });
        });
      }
      return attempt(false).then(function () { store.del = store.del.filter(function (x) { return x !== d; }); save(); });
    }
    /* Every unfinished delete, oldest first, one at a time (a second call shares the running one). true: none left. */
    var delP = null;
    function finishDelete() {
      if (!Friends.delPending(store)) return Promise.resolve(true);
      if (!configured(cfg)) return Promise.reject(FcError('config'));
      if (delP) return delP;
      var mine = delP = (function next() { return Friends.delPending(store) ? delOne(store.del[0]).then(next) : Promise.resolve(true); })();
      delP.then(function () { if (delP === mine) delP = null; }, function () { if (delP === mine) delP = null; });
      return delP;
    }

    return {
      store: function () { return store; },
      save: save,
      signedIn: function () { return !!(store.uid && store.rt); },
      op: op,
      sync: sync,
      startDelete: startDelete,
      finishDelete: finishDelete,
      delPending: function () { return Friends.delPending(store); },
      /* Fix round 2: the tap saves the confirmed delete (delGo) and holds the ID; unmark lets go after a commit that failed */
      markDelete: function () { if (!store.uid) return false; store.delGo = store.uid; held = true; save(); return true; },
      unmark: function () { store.delGo = null; held = false; save(); },
      held: function () { return held; },
      setTest: function (on) { store.test = !!on; save(); },
      /* FC5 (tech spec section 4): the push token goes to the server with op hello, only when it is new or changed, and only
         with an ID (never signs up). tok is kept once the server has it, so a failed send is tried again at the next start.
         Resolves true when sent, false when there was nothing to send; rejects as op does (offline, error). */
      sendTok: function (tok) {
        if (!Friends.tokenOk(tok) || tok === store.tok || !store.uid || !store.rt) return Promise.resolve(false);
        return op('hello', { tok: tok }, { signUp: false }).then(function (r) {
          if (!r) return false;
          store.tok = tok; save(); return true;
        });
      },
      /* FC-D14: the notification permission is asked once, on the first Challenge or Accept */
      setAsk: function () { store.ask = true; store.rechk = false; save(); }, /* FC6a fix 4: the check after a delete is done once */
      /* FC5 fix round 1, fix 6: a restored backup's ask and tok (FC-D30) are another phone's: ask again here */
      resetPush: function () { store.ask = false; store.tok = null; save(); },
      setCol: function (c) { if (c === 'w' || c === 'b' || c === 'r') { store.col = c; save(); } },
      name: function (opp, n, t) { var ok = Friends.name(store, opp, n, t); if (ok) save(); return ok; },
      setLaunch: function (url, t) { store.launch = { url: url, t: t }; save(); },
      /* FC4: the friend board. Each change is saved at once (the pending move before any call, FC-D13). */
      queue: function (gid, mv, t) { var ok = Friends.queue(store, gid, mv, t); if (ok) save(); return ok; },
      settleSend: function (gid, err) { var r = Friends.settleSend(store, gid, err); save(); return r; },
      record: function (gid) { var ok = Friends.record(store, gid); if (ok) save(); return ok; },
      offered: function (gid) { Friends.offered(store, gid); save(); },
      remember: function (code) { Friends.remember(store, code); save(); }
    };
  }

  return { make: make, configured: configured };
});
