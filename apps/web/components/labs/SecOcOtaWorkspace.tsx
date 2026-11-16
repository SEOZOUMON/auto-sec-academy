"use client";

import { useMemo, useState } from "react";
import type { LabDefinition } from "../../data/labs";

const payload = "112233445566778899AABBCCDDEEFF00112233445566778899AABBCCDDEEFF00112233445566778899AABBCCDDEEFF00";
const key = "4B5345434F435F44454D4F5F4B4559";
const currentFreshness = "0000002A";
const staleFreshness = "00000019";

type Package = {
  name: string;
  version: string;
  sha256: string;
  signature: string;
  expected: boolean;
  reason: string;
};

const packages: Package[] = [
  {
    name: "ecu_gateway_v3.2.pkg",
    version: "3.2.0",
    sha256: "8bf4c4a8f3a2c74d7b4e5e2a8b7a0b2f6d5f3d09e6a1e2c3b4a5968776655443",
    signature: "ECDSA-P256 valide · version antérieure",
    expected: false,
    reason: "Rejet : downgrade de version, même si la signature historique est valide.",
  },
  {
    name: "ecu_gateway_v3.3_mod.pkg",
    version: "3.3.0",
    sha256: "0000c4a8f3a2c74d7b4e5e2a8b7a0b2f6d5f3d09e6a1e2c3b4a5968776655443",
    signature: "ECDSA-P256 invalide",
    expected: false,
    reason: "Rejet : empreinte SHA-256 altérée et signature non vérifiable.",
  },
  {
    name: "ecu_gateway_v3.4_signed.pkg",
    version: "3.4.0",
    sha256: "f4e3d2c1b0a9988776655443322110ffeeddccbbaa0099887766554433221100",
    signature: "ECDSA-P256 valide · SUMS approuvé",
    expected: true,
    reason: "Accepté : version monotone, empreinte attendue et signature valide.",
  },
];

const sbox = [
  0x63, 0x7c, 0x77, 0x7b, 0xf2, 0x6b, 0x6f, 0xc5, 0x30, 0x01, 0x67, 0x2b, 0xfe, 0xd7, 0xab, 0x76,
  0xca, 0x82, 0xc9, 0x7d, 0xfa, 0x59, 0x47, 0xf0, 0xad, 0xd4, 0xa2, 0xaf, 0x9c, 0xa4, 0x72, 0xc0,
  0xb7, 0xfd, 0x93, 0x26, 0x36, 0x3f, 0xf7, 0xcc, 0x34, 0xa5, 0xe5, 0xf1, 0x71, 0xd8, 0x31, 0x15,
  0x04, 0xc7, 0x23, 0xc3, 0x18, 0x96, 0x05, 0x9a, 0x07, 0x12, 0x80, 0xe2, 0xeb, 0x27, 0xb2, 0x75,
  0x09, 0x83, 0x2c, 0x1a, 0x1b, 0x6e, 0x5a, 0xa0, 0x52, 0x3b, 0xd6, 0xb3, 0x29, 0xe3, 0x2f, 0x84,
  0x53, 0xd1, 0x00, 0xed, 0x20, 0xfc, 0xb1, 0x5b, 0x6a, 0xcb, 0xbe, 0x39, 0x4a, 0x4c, 0x58, 0xcf,
  0xd0, 0xef, 0xaa, 0xfb, 0x43, 0x4d, 0x33, 0x85, 0x45, 0xf9, 0x02, 0x7f, 0x50, 0x3c, 0x9f, 0xa8,
  0x51, 0xa3, 0x40, 0x8f, 0x92, 0x9d, 0x38, 0xf5, 0xbc, 0xb6, 0xda, 0x21, 0x10, 0xff, 0xf3, 0xd2,
  0xcd, 0x0c, 0x13, 0xec, 0x5f, 0x97, 0x44, 0x17, 0xc4, 0xa7, 0x7e, 0x3d, 0x64, 0x5d, 0x19, 0x73,
  0x60, 0x81, 0x4f, 0xdc, 0x22, 0x2a, 0x90, 0x88, 0x46, 0xee, 0xb8, 0x14, 0xde, 0x5e, 0x0b, 0xdb,
  0xe0, 0x32, 0x3a, 0x0a, 0x49, 0x06, 0x24, 0x5c, 0xc2, 0xd3, 0xac, 0x62, 0x91, 0x95, 0xe4, 0x79,
  0xe7, 0xc8, 0x37, 0x6d, 0x8d, 0xd5, 0x4e, 0xa9, 0x6c, 0x56, 0xf4, 0xea, 0x65, 0x7a, 0xae, 0x08,
  0xba, 0x78, 0x25, 0x2e, 0x1c, 0xa6, 0xb4, 0xc6, 0xe8, 0xdd, 0x74, 0x1f, 0x4b, 0xbd, 0x8b, 0x8a,
  0x70, 0x3e, 0xb5, 0x66, 0x48, 0x03, 0xf6, 0x0e, 0x61, 0x35, 0x57, 0xb9, 0x86, 0xc1, 0x1d, 0x9e,
  0xe1, 0xf8, 0x98, 0x11, 0x69, 0xd9, 0x8e, 0x94, 0x9b, 0x1e, 0x87, 0xe9, 0xce, 0x55, 0x28, 0xdf,
  0x8c, 0xa1, 0x89, 0x0d, 0xbf, 0xe6, 0x42, 0x68, 0x41, 0x99, 0x2d, 0x0f, 0xb0, 0x54, 0xbb, 0x16,
];

function aesCmac(keyHex: string, messageHex: string) {
  const keyBytes = keyHex.match(/../g)?.map((value) => Number.parseInt(value, 16)) ?? [];
  const message = messageHex.match(/../g)?.map((value) => Number.parseInt(value, 16)) ?? [];
  const rcon = [0, 1, 2, 4, 8, 16, 32, 64, 128, 27, 54];
  const expanded = [...keyBytes];
  const rotate = (word: number[]) => [...word.slice(1), word[0]].map((value) => sbox[value]);
  for (let index = 16; index < 176; index += 4) {
    let word = expanded.slice(index - 4, index);
    if (index % 16 === 0) word = rotate(word).map((value, item) => value ^ (item === 0 ? rcon[index / 16] : 0));
    for (let item = 0; item < 4; item += 1) expanded[index + item] = expanded[index - 16 + item] ^ word[item];
  }
  const multiply = (left: number, right: number) => {
    let result = 0;
    for (let bit = 0; bit < 8; bit += 1) {
      if (right & 1) result ^= left;
      left = left & 0x80 ? (left << 1) ^ 0x11b : left << 1;
      right >>= 1;
    }
    return result & 0xff;
  };
  const encrypt = (input: number[]) => {
    const state = [...input];
    const addKey = (round: number) => state.forEach((value, index) => { state[index] = value ^ expanded[round * 16 + index]; });
    const shift = () => {
      const copy = [...state];
      for (let row = 0; row < 4; row += 1) for (let column = 0; column < 4; column += 1) state[row + column * 4] = copy[row + ((column + row) % 4) * 4];
    };
    const mix = () => {
      for (let column = 0; column < 4; column += 1) {
        const index = column * 4;
        const [a, b, c, d] = state.slice(index, index + 4);
        state[index] = multiply(a, 2) ^ multiply(b, 3) ^ c ^ d;
        state[index + 1] = a ^ multiply(b, 2) ^ multiply(c, 3) ^ d;
        state[index + 2] = a ^ b ^ multiply(c, 2) ^ multiply(d, 3);
        state[index + 3] = multiply(a, 3) ^ b ^ c ^ multiply(d, 2);
      }
    };
    addKey(0);
    for (let round = 1; round <= 10; round += 1) {
      state.forEach((value, index) => { state[index] = sbox[value]; });
      shift();
      if (round !== 10) mix();
      addKey(round);
    }
    return state;
  };
  const xor = (left: number[], right: number[]) => left.map((value, index) => value ^ right[index]);
  const zero = new Array(16).fill(0);
  const l = encrypt(zero);
  const dbl = (value: number[]) => {
    const output = new Array(16).fill(0);
    let carry = 0;
    for (let index = 15; index >= 0; index -= 1) {
      output[index] = ((value[index] << 1) & 0xff) | carry;
      carry = value[index] & 0x80 ? 1 : 0;
    }
    if (carry) output[15] ^= 0x87;
    return output;
  };
  const k1 = dbl(l);
  const k2 = dbl(k1);
  const blocks = Math.max(1, Math.ceil(message.length / 16));
  const complete = message.length > 0 && message.length % 16 === 0;
  const last = complete
    ? xor(message.slice((blocks - 1) * 16), k1)
    : xor([...message.slice((blocks - 1) * 16), 0x80, ...new Array(15 - (message.length % 16)).fill(0)], k2);
  let state = zero;
  for (let index = 0; index < blocks - 1; index += 1) state = encrypt(xor(state, message.slice(index * 16, index * 16 + 16)));
  return encrypt(xor(state, last)).slice(0, 4).map((byte) => byte.toString(16).padStart(2, "0")).join("").toUpperCase();
}

export default function SecOcOtaWorkspace({ lab, onValidated }: { lab: LabDefinition; onValidated: () => void }) {
  const [freshness, setFreshness] = useState(currentFreshness);
  const [tag, setTag] = useState("");
  const [status, setStatus] = useState("Trame authentique en attente d’analyse.");
  const [replayRejected, setReplayRejected] = useState(false);
  const [secocValid, setSecocValid] = useState(false);
  const [decisions, setDecisions] = useState<Record<string, "accept" | "reject">>({});
  const [validated, setValidated] = useState(false);
  const [busy, setBusy] = useState(false);

  const frame = useMemo(() => `${payload}${freshness}${tag || "????????"}`, [freshness, tag]);
  const otaValid = packages.every((item) => decisions[item.name] === (item.expected ? "accept" : "reject"));

  const tryReplay = () => {
    setReplayRejected(true);
    setSecocValid(false);
    setStatus("SECOC_VERIFICATION_FAILED: Stale Freshness Value");
  };

  const calculate = () => {
    setBusy(true);
    const result = aesCmac(key, `${payload}${freshness}`);
    setTag(result);
    setStatus(`CMAC-AES tronqué calculé avec K_SECOC · tag ${result}`);
    setBusy(false);
  };

  const verify = () => {
    if (!tag || freshness !== currentFreshness) {
      setStatus("SECOC_VERIFICATION_FAILED: tag absent ou Freshness Value non courante");
      return;
    }
    setSecocValid(true);
    setStatus("SECOC_VERIFICATION_OK: compteur accepté par l’ECU CAN-FD");
  };

  const choosePackage = (item: Package, decision: "accept" | "reject") => {
    setDecisions((current) => ({ ...current, [item.name]: decision }));
  };

  const complete = () => {
    if (!secocValid || !otaValid || validated) return;
    setValidated(true);
    onValidated();
  };

  return (
    <section className="secocOtaWorkspace">
      <article className="secocMission">
        <p className="eyebrow">MISSION A · CAN-FD / AUTOSAR SECOC</p>
        <h2>Authentifier une trame de 64 octets</h2>
        <p>Le payload applicatif est suivi de la Freshness Value et d’un CMAC-AES tronqué. Le calculateur utilise une clé symétrique extraite du banc.</p>
        <div className="canfdFrame">
          <div><strong>Payload authentique</strong><span>48 octets</span><code>{payload.slice(0, 32)}…</code></div>
          <div><strong>FV</strong><span>4 octets</span><code>{freshness}</code></div>
          <div><strong>CMAC-AES</strong><span>4 octets</span><code>{tag || "????????"}</code></div>
        </div>
        <div className="secocControls">
          <label>Freshness Value courante
            <input onChange={(event) => setFreshness(event.target.value.toUpperCase())} value={freshness} />
          </label>
          <label>K_SECOC extraite
            <input readOnly value={key} />
          </label>
        </div>
        <div className="secocActions">
          <button className="secondaryButton" onClick={tryReplay} type="button">Rejouer l’ancienne trame</button>
          <button className="secondaryButton" disabled={busy} onClick={calculate} type="button">Calculer le CMAC</button>
          <button className="primaryButton" onClick={verify} type="button">Vérifier sur l’ECU</button>
        </div>
        <p className={secocValid ? "feedback success" : replayRejected ? "feedback error" : "feedback"}>{status}</p>
        <code className="secocRawFrame">CAN-FD 0x0B0##{frame}</code>
      </article>

      <article className="secocMission">
        <p className="eyebrow">MISSION B · UNECE R156 / SUMS</p>
        <h2>Auditer les paquets OTA</h2>
        <p>Pour chaque manifeste, choisissez explicitement <strong>Accepter</strong> ou <strong>Rejeter</strong>. L’objectif est de refuser les downgrades et toute altération d’empreinte.</p>
        <div className="otaPackages">
          {packages.map((item) => (
            <div className={`otaPackage ${decisions[item.name] ? "selected" : ""}`} key={item.name}>
              <div><strong>{item.name}</strong><span>Version {item.version}</span></div>
              <pre>{`{"version":"${item.version}","sha256":"${item.sha256}","signature":"${item.signature}"}`}</pre>
              <small>{decisions[item.name] ? item.reason : "Décision requise"}</small>
              <div className="otaActions">
                <button className="secondaryButton" onClick={() => choosePackage(item, "reject")} type="button">Rejeter</button>
                <button className="primaryButton" onClick={() => choosePackage(item, "accept")} type="button">Approuver</button>
              </div>
            </div>
          ))}
        </div>
        <button className="primaryButton" disabled={!secocValid || !otaValid} onClick={complete} type="button">
          {validated ? `✓ ${lab.flag}` : "Valider l’audit SecOC + OTA"}
        </button>
      </article>
    </section>
  );
}
