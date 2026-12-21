import { describe, it, expect } from "vitest";
import { MAX_JSON_BYTES, readJsonLimited } from "../lib/request-body";

describe("bounded JSON requests",()=>{
  it("reads a valid object and rejects invalid JSON and non-objects",async()=>{
    expect(await readJsonLimited(new Request("http://example.test",{method:"POST",body:'{"answer":"yes"}'}))).toEqual({answer:"yes"});
    await expect(readJsonLimited(new Request("http://example.test",{method:"POST",body:'['}))).rejects.toThrow("valid JSON object");
    await expect(readJsonLimited(new Request("http://example.test",{method:"POST",body:'[]'}))).rejects.toThrow("valid JSON object");
  });
  it("limits advertised length and streamed bytes even if no length is provided",async()=>{
    const announced=new Request("http://example.test",{method:"POST",headers:{"content-length":String(MAX_JSON_BYTES+1)},body:'{}'});
    await expect(readJsonLimited(announced)).rejects.toMatchObject({status:413});
    const oversized=new Request("http://example.test",{method:"POST",body:JSON.stringify({text:"x".repeat(MAX_JSON_BYTES)})});
    await expect(readJsonLimited(oversized)).rejects.toMatchObject({status:413});
  });
});
