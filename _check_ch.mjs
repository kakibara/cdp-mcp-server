import CDP from 'chrome-remote-interface';

const targets = await CDP.List({ host: 'localhost', port: 9022 });
const page = targets.find(t => t.type === 'page');
const client = await CDP({ host: 'localhost', port: 9022, target: page.id });

const { result } = await client.Runtime.evaluate({
  expression: `(function() {
    var container = document.querySelector('.p-client_container');
    var fiberKey = Object.keys(container).find(function(k) { return k.startsWith('__reactFiber') || k.startsWith('__reactContainer'); });
    var fiber = container[fiberKey];
    var queue = [fiber]; var visited = new Set(); var store = null;
    while (queue.length > 0) { var c = queue.shift(); if (!c || visited.has(c)) continue; visited.add(c);
      if (c.pendingProps && c.pendingProps.store && typeof c.pendingProps.store.getState === 'function') { store = c.pendingProps.store; break; }
      if (c.child) queue.push(c.child); if (c.sibling) queue.push(c.sibling); if (c.return) queue.push(c.return);
    }
    if (!store) return JSON.stringify({error:'no store'});
    var state = store.getState();
    var teamId = state.workspaces.focusedWorkspace;
    var token = state.workspaces.workspacesMeta[teamId].token;
    
    // Check if conversations.list returns this channel
    return fetch('/api/conversations.list', {
      method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded'}, credentials: 'include',
      body: 'token=' + token + '&types=public_channel,private_channel&exclude_archived=false&limit=200'
    }).then(function(r){return r.json()}).then(function(d){
      if (!d.ok) return JSON.stringify({error: d.error});
      var channels = d.channels || [];
      var found = channels.find(function(ch) { return ch.id === 'C0ABGJLCY2W'; });
      var jpChannels = channels.filter(function(ch) { return /[^\x00-\x7F]/.test(ch.name); });
      return JSON.stringify({
        totalChannels: channels.length,
        hasMore: !!d.response_metadata && !!d.response_metadata.next_cursor,
        foundTarget: !!found,
        foundTargetName: found ? found.name : null,
        jpChannelCount: jpChannels.length,
        jpSamples: jpChannels.slice(0, 3).map(function(ch) { return { id: ch.id, name: ch.name }; })
      });
    });
  })()`,
  awaitPromise: true,
  returnByValue: true,
});
console.log(result.value);
await client.close();
