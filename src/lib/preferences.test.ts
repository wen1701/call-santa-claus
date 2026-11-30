import { describe, expect, it } from "vitest";
import { restorePreferences } from "./preferences";

describe("saved preference recovery", () => {
  it("recovers from malformed JSON, missing arrays and invalid languages", () => {
    for (const raw of [null, "{", "null", "[]", '{"children":null,"language":"__proto__"}'])
      expect(restorePreferences(raw)).toEqual({ children: [], language: "en" });
  });
  it("retains valid profiles while dropping malformed, duplicate and excess records", () => {
    const profile = {id:"1",name:" Alex ",age:6,wish:"A train",deed:"Helped",privateField:"omit"};
    const restored = restorePreferences(JSON.stringify({language:"es",children:[null,{},profile,profile,{...profile,id:"bad",age:-1},...[2,3,4,5].map(id=>({...profile,id:String(id)}))]}));
    expect(restored.language).toBe("es");
    expect(restored.children.map(c=>c.id)).toEqual(["1","2","3","4"]);
    expect(restored.children[0]).toEqual({id:"1",name:"Alex",age:6,wish:"A train",deed:"Helped"});
  });
});
