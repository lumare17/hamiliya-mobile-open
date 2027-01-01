// Ready to place in tests/: requires only the application's installed Expo graph.
// Run from the project root with node --test tests/dependency-forge-security.test.mjs.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { generateKeyPairSync, privateEncrypt, constants } from "node:crypto";

const projectRequire = createRequire(resolve(process.cwd(), "package.json"));
const expoRequire = createRequire(projectRequire.resolve("expo/package.json"));
const cliRequire = createRequire(expoRequire.resolve("@expo/cli/package.json"));
const certificatesPath = cliRequire.resolve("@expo/code-signing-certificates");
const certificatesRequire = createRequire(certificatesPath);
const forge = cliRequire("node-forge");
const certificates = cliRequire("@expo/code-signing-certificates");
const key = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicExponent: 65537,
  publicKeyEncoding: { type: "pkcs1", format: "pem" },
  privateKeyEncoding: { type: "pkcs1", format: "pem" },
});
// Test-only keys stay in memory; never read the developer's keychain/certificates.
const publicKey = forge.pki.publicKeyFromPem(key.publicKey);
const privateKey = forge.pki.privateKeyFromPem(key.privateKey);
const message = "Hamiliya security regression: synthetic input only";
const digest = forge.md.sha256.create().update(message).digest().getBytes();
const a = forge.asn1;
const value = (type, content, constructed = false) =>
  a.create(a.Class.UNIVERSAL, type, constructed, content);
const oid = () => value(a.Type.OID, a.oidToDer(forge.oids.sha256).getBytes());
const nullParameter = (content = "") => value(a.Type.NULL, content);
const extra = () => value(a.Type.OCTETSTRING, "synthetic unconsumed bytes");

function signDigestInfo(algorithm, outerExtra = []) {
  const info = value(
    a.Type.SEQUENCE,
    [
      value(a.Type.SEQUENCE, algorithm, true),
      value(a.Type.OCTETSTRING, digest),
      ...outerExtra,
    ],
    true,
  );
  const der = Buffer.from(a.toDer(info).getBytes(), "binary");
  const padding = 256 - der.length - 3;
  assert.ok(padding >= 8);
  const encoded = Buffer.concat([
    Buffer.from([0, 1]),
    Buffer.alloc(padding, 255),
    Buffer.from([0]),
    der,
  ]);
  // A synthetic raw signature makes parser acceptance testable. It does not
  // claim an end-to-end signature forgery without access to a private key.
  return privateEncrypt(
    { key: key.privateKey, padding: constants.RSA_NO_PADDING },
    encoded,
  ).toString("binary");
}

test("Expo CLI and code-signing helpers consume the same hardened forge", () => {
  assert.equal(
    cliRequire.resolve("node-forge"),
    certificatesRequire.resolve("node-forge"),
  );
});
test("SHA256 AlgorithmIdentifier accepts OID and empty NULL", () => {
  assert.equal(
    publicKey.verify(digest, signDigestInfo([oid(), nullParameter()])),
    true,
  );
});
test("SHA256 AlgorithmIdentifier retains absent-NULL compatibility", () => {
  assert.equal(publicKey.verify(digest, signDigestInfo([oid()])), true);
});
for (const [name, algorithm] of [
  ["extra element after NULL", () => [oid(), nullParameter(), extra()]],
  ["extra element without NULL", () => [oid(), extra()]],
  ["duplicate NULL", () => [oid(), nullParameter(), nullParameter()]],
  ["nonempty NULL", () => [oid(), nullParameter("synthetic hidden payload")]],
])
  test(`RSA rejects malformed nested AlgorithmIdentifier: ${name}`, () => {
    assert.throws(
      () => publicKey.verify(digest, signDigestInfo(algorithm())),
      /DigestInfo/,
    );
  });
test("existing outer DigestInfo extra-element rejection is retained", () => {
  assert.throws(
    () =>
      publicKey.verify(
        digest,
        signDigestInfo([oid(), nullParameter()], [extra()]),
      ),
    /DigestInfo/,
  );
});
test("a different digest cannot verify", () => {
  const otherDigest =
    digest.slice(0, -1) +
    String.fromCharCode(digest.charCodeAt(digest.length - 1) ^ 1);
  assert.equal(
    publicKey.verify(otherDigest, signDigestInfo([oid(), nullParameter()])),
    false,
  );
});
for (const name of ["sha256", "sha512"])
  test(`ordinary RSA ${name} sign/verify remains valid`, () => {
    const hash = forge.md[name].create().update(message);
    const signature = privateKey.sign(hash);
    assert.equal(publicKey.verify(hash.digest().getBytes(), signature), true);
  });
test("RSA-PSS verification is unaffected", () => {
  const hash = forge.md.sha256.create().update(message);
  const scheme = () =>
    forge.pss.create({
      md: forge.md.sha256.create(),
      mgf: forge.mgf.mgf1.create(forge.md.sha256.create()),
      saltLength: 32,
    });
  const signature = privateKey.sign(hash, scheme());
  assert.equal(
    publicKey.verify(hash.digest().getBytes(), signature, scheme()),
    true,
  );
});
const keyPair = { publicKey, privateKey };
const certificate = certificates.generateSelfSignedCodeSigningCertificate({
  keyPair,
  commonName: "Synthetic Hamiliya dependency test only",
  validityNotBefore: new Date(Date.now() - 60_000),
  validityNotAfter: new Date(Date.now() + 86_400_000),
});
test("Expo self-signed certificate generation and validation remain valid", () => {
  certificates.validateSelfSignedCertificate(certificate, keyPair);
});
test("Expo certificate PEM roundtrip remains valid", () => {
  const parsed = certificates.convertCertificatePEMToCertificate(
    certificates.convertCertificateToCertificatePEM(certificate),
  );
  certificates.validateSelfSignedCertificate(parsed, keyPair);
});
test("PEM decoder retains certificate string and Buffer compatibility", () => {
  const pem = certificates.convertCertificateToCertificatePEM(certificate);
  const decoded = forge.pem.decode(pem);
  assert.equal(decoded.length, 1);
  assert.equal(decoded[0].type, "CERTIFICATE");
  assert.ok(decoded[0].body.length > 0);
  assert.deepEqual(forge.pem.decode(Buffer.from(pem)), decoded);
});
test("Expo SHA256 manifest-buffer signature remains valid", () => {
  const signature = certificates.signBufferRSASHA256AndVerify(
    privateKey,
    certificate,
    Buffer.from(message),
  );
  assert.equal(
    publicKey.verify(
      digest,
      Buffer.from(signature, "base64").toString("binary"),
    ),
    true,
  );
});
test("Expo CSR generation/PEM/verification remain valid", () => {
  const csr = certificates.generateCSR(
    keyPair,
    "Synthetic Hamiliya CSR test only",
  );
  const parsed = certificates.convertCSRPEMToCSR(
    certificates.convertCSRToCSRPEM(csr),
  );
  assert.equal(parsed.verify(), true);
});
