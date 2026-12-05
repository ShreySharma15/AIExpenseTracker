import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {runInNewContext} from "node:vm";
test("service-worker push/click mock rejects external links/images and focuses approved authenticated destinations without caching financial data",async()=>{
 const handlers:Record<string,(event:unknown)=>void>={},shown:{title:string;options:{body:string;image?:string;data:{path:string}}}[]=[],navigated:string[]=[];
 const self={location:{origin:"https://example.invalid"},addEventListener:(name:string,fn:(event:unknown)=>void)=>handlers[name]=fn,registration:{showNotification:async(title:string,options:typeof shown[number]["options"])=>{shown.push({title,options});}},clients:{matchAll:async()=>[{url:"https://example.invalid/settings",navigate:async(path:string)=>navigated.push(path),focus:async()=>true}],openWindow:async(path:string)=>navigated.push(path)}};
 const source=await readFile(new URL("../public/sw.js",import.meta.url),"utf8");
 runInNewContext(source,{self,URL,Request,Response});
 let pending:Promise<unknown>=Promise.resolve();const waitUntil=(p:Promise<unknown>)=>pending=p;
 handlers.push({data:{json:()=>({body:"Generic fictional check-in",url:"https://evil.invalid/steal",image:"https://evil.invalid/image.png",tag:"synthetic"})},waitUntil});await pending;
 assert.equal(shown[0].options.data.path,"/notifications");assert.equal(shown[0].options.image,undefined);
 handlers.notificationclick({notification:{close:()=>{},data:shown[0].options.data},action:"open",waitUntil});await pending;assert.deepEqual(navigated,["/notifications"]);
 handlers.notificationclick({notification:{close:()=>{},data:{path:"/insights?period=week&day=2026-12-06"}},action:"add",waitUntil});await pending;assert.equal(navigated[1],"/add?tab=expense");
 assert.doesNotMatch(source,/cache\.(?:put|add)\(.*(?:api|transactions|insights)/u);
});

test("installed-PWA service worker leaves notification POST Origin/JSON/body untouched", async () => {
  const handlers: Record<string, (event: unknown) => void> = {};
  const self = {
    location: { origin: "https://stash.example.test" },
    addEventListener: (name: string, fn: (event: unknown) => void) =>
      (handlers[name] = fn),
  };
  runInNewContext(
    await readFile(new URL("../public/sw.js", import.meta.url), "utf8"),
    { self, URL, Request, Response },
  );
  const body = JSON.stringify({
    action: "register",
    label: "Fictional device",
  });
  const request = new Request("https://stash.example.test/api/notifications", {
    method: "POST",
    headers: {
      Origin: "https://stash.example.test",
      "Content-Type": "application/json; charset=utf-8",
    },
    body,
  });
  let intercepted = 0;
  handlers.fetch({
    request,
    respondWith: () => {
      intercepted++;
    },
  });
  assert.equal(intercepted, 0);
  assert.equal(await request.text(), body);
  assert.equal(request.headers.get("origin"), "https://stash.example.test");
  assert.equal(
    request.headers.get("content-type"),
    "application/json; charset=utf-8",
  );
});
