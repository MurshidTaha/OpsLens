export const sample=[
['10:00:00','gateway','info','New deployment completed'],
['10:01:02','database','warn','Connection pool saturation reached 95 percent'],
['10:01:08','database','error','Connection acquisition timeout after 5000 ms'],
['10:01:09','orders','error','Database connection timeout while creating order'],
['10:01:11','gateway','error','Upstream orders service returned HTTP 503'],
['10:01:21','orders','error','Database connection timeout while creating order'],
['10:01:25','database','error','Connection acquisition timeout after 5000 ms'],
['10:02:00','gateway','warn','Request latency threshold exceeded'],
['10:03:00','database','info','Pool capacity restored'],
['10:03:05','orders','info','Order creation succeeded']
].map(([time,service,level,message])=>JSON.stringify({timestamp:'2026-01-15T'+time+'Z',service,level,message})).join('\n');
export const runbooks=[
{id:'db',title:'Database connection exhaustion',text:'Connection pool saturation, database connection timeout, connection acquisition timeout, database client failures. Check active connections and pool utilization; examine slow queries and recent deploy changes; restore capacity safely; verify error rate and successful transactions.'},
{id:'deploy',title:'Deployment regression',text:'Recent rollout followed by error spikes. Compare versions and health checks, inspect changes, consider approved rollback after confirming correlation, verify stability.'},
{id:'network',title:'Upstream service unavailable',text:'HTTP 502 or 503, dependency unavailable, gateway timeout. Check upstream health, connection latency, DNS and service endpoints; verify dependency recovery and request success.'},
{id:'auth',title:'Authentication failures',text:'JWT expiration, invalid credentials, repeated 401 and 403. Inspect identity provider status, clock skew, token lifetime and signing key rotation; verify secure successful requests.'},
{id:'disk',title:'Storage capacity exhausted',text:'Disk full, no space left on device, persistent volume errors. Verify utilization and growth, rotate approved logs or extend volume, verify writes and service recovery.'},
{id:'memory',title:'Memory pressure and process termination',text:'OOM, out of memory, killed process, memory limit. Inspect resident memory and recent allocation trends, restart safely if appropriate, investigate memory leaks and confirm sustained recovery.'}
];

