import assert from "node:assert/strict";
import { createHash,randomUUID } from "node:crypto";
import { registerHooks } from "node:module";

// Replace only Next's bundler marker. Actual Supabase client requests go to PGlite.
export async function testMerchant(db) {
  const hook = registerHooks({
    resolve(id,context,next) {
      if (id === "server-only") return {url:"data:text/javascript,export default {}",shortCircuit:true};
      return next(id,context);
    }
  });
  const { merchant } = await import("../src/lib/merchant-api.ts");
  hook.deregister();
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://test.invalid";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "local-test";
  const original = global.fetch;
  global.fetch = async (url,init) => {
    assert.equal(String(url),"https://test.invalid/rest/v1/rpc/merchant_device");
    const { op,secret,payload } = JSON.parse(init.body);
    const { rows } = await db.query("select public.merchant_device($1,$2,$3::jsonb) as reply",
      [op,secret,JSON.stringify(payload)]);
    return Response.json(rows[0].reply);
  };
  try {
    const code = "a".repeat(32);
    await db.query("select public.merchant_admin('issue',jsonb_build_object('digest',$1::text))",
      [createHash("sha256").update(code).digest("hex")]);
    const call = (op,body,headers={}) => merchant(new Request("https://test.invalid/",{
      method:op==="check"?"GET":op==="revoke"?"DELETE":"POST",
      headers:{"content-type":"application/json",...headers},body:JSON.stringify(body)
    }),op);
    const pair = {code,name:"Test"};
    const response = await call("pair",pair);
    assert.equal(response.status,200);
    const {device_id,token} = await response.json();
    assert.equal((await call("pair",pair)).status,401);
    const auth = {authorization:"Bearer "+token};
    assert.equal((await call("check",undefined,auth)).status,204);
    const event = {event_id:randomUUID(),device_id,provider:"gopay_merchant",amount:50002,
      currency:"IDR",notification_at:new Date().toISOString(),reference_id:null};
    const headers = {...auth,"idempotency-key":event.event_id,"x-sent-at":event.notification_at};
    assert.equal((await call("event",event,{...headers,"x-sent-at":"2020-01-01T00:00:00Z"})).status,422);
    assert.equal((await call("event",{...event,raw:"forbidden"},headers)).status,422);
    for (const status of ["matched","duplicate"]) {
      assert.equal((await (await call("event",event,headers)).json()).status,status);
    }
    assert.equal((await call("event",{...event,amount:123},headers)).status,409);
    assert.equal((await call("revoke",undefined,auth)).status,204);
    assert.equal((await call("event",event,headers)).status,401);
    console.log("OK: kontrak Android, handler REST, klien Supabase dan RPC lokal.");
  } finally { global.fetch=original; }
}
