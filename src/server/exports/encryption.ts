import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { sha256 } from "../../domain/recovery.ts";
const magic=Buffer.from("ET25GCM1");
/** Portable user-owned 32-byte key; no machine-bound DPAPI dependency. */
export function encryptBackup(plaintext:Uint8Array,key:Uint8Array){
  if(key.length!==32)throw Error("A 32-byte backup key is required.");
  const nonce=randomBytes(12),cipher=createCipheriv("aes-256-gcm",key,nonce);cipher.setAAD(magic);
  const body=Buffer.concat([cipher.update(plaintext),cipher.final()]);
  return Buffer.concat([magic,nonce,cipher.getAuthTag(),Buffer.from(sha256(plaintext),"hex"),body]);
}
export function decryptBackup(encrypted:Uint8Array,key:Uint8Array){
  const input=Buffer.from(encrypted);
  if(key.length!==32||input.length<68||!input.subarray(0,8).equals(magic))throw Error("Invalid encrypted backup or key.");
  try{
    const decipher=createDecipheriv("aes-256-gcm",key,input.subarray(8,20));decipher.setAAD(magic);decipher.setAuthTag(input.subarray(20,36));
    const result=Buffer.concat([decipher.update(input.subarray(68)),decipher.final()]);
    if(sha256(result)!==input.subarray(36,68).toString("hex"))throw Error("Checksum mismatch.");
    return result;
  }catch{throw Error("Backup authentication failed. Check the key and file integrity.");}
}
