"use client";

import { useState } from "react";
import type { LabDefinition } from "../../data/labs";

const outputs: Record<string, string[]> = {
  file: ["ecu_brake_v2.bin: ARM Cortex-M firmware, raw binary, 512 KiB"],
  binwalk: ["DECIMAL       HEXADECIMAL     DESCRIPTION", "0             0x0             ARM Cortex-M vector table", "32768         0x8000          UART bootloader strings", "196608        0x30000         AES key material, .rodata"],
  strings: ["UART_BOOT_RECOVERY", "JTAG_UNLOCK_DISABLED", "AES_KEY=DE AD BE EF 13 37 C0 DE", "CAN_ID_BRAKE_STATUS=0x320"],
  "arm-none-eabi-objdump": ["08008120 <uart_boot>:", " 08008120:  b510        push {r4, lr}", " 08008124:  4803        ldr r0, [pc, #12] ; UART_RX", " 08008128:  2001        movs r0, #1", " 0800812a:  bd10        pop {r4, pc}"],
  hexdump: ["00030000  41 45 53 5f 4b 45 59 3d  DE AD BE EF 13 37 C0 DE  |AES_KEY=........|", "00030010  55 41 52 54 5f 42 4f 4f 54  UART_BOOT_RECOVERY"],
};

export default function ReverseWorkspace({ lab, onValidated }: { lab: LabDefinition; onValidated: () => void }) {
  const [terminal, setTerminal] = useState<string[]>(["root@reverse-lab:~# firmware prêt : ecu_brake_v2.bin"]);
  const [command, setCommand] = useState("");
  const [evidence, setEvidence] = useState<string[]>([]);

  function execute(raw: string) {
    const input = raw.trim();
    if (!input) return;
    const key = input.startsWith("arm-none-eabi-objdump") ? "arm-none-eabi-objdump" : input.split(/\s+/)[0];
    const result = outputs[key] ?? [`Commande simulée : ${input}`, "Aucun résultat exploitable."];
    setTerminal((current) => [...current, `root@reverse-lab:~# ${input}`, ...result]);
    if (["binwalk", "strings", "arm-none-eabi-objdump", "hexdump"].includes(key)) setEvidence((current) => [...new Set([...current, key])]);
    if (["binwalk", "strings", "hexdump"].every((item) => [...evidence, key].includes(item))) onValidated();
  }

  return (
    <section className="specializedWorkspace reverseWorkspace">
      <div className="workspaceIntro"><p className="level">ARM CORTEX-M · ANALYSE STATIQUE</p><h2>Terminal firmware</h2><p>Utilise les commandes d’analyse pour trianguler le bootloader UART et la clé AES en dur.</p></div>
      <div className="reverseTerminal">
        <div className="terminalOutput reverseOutput">{terminal.map((line, index) => <div key={`${line}-${index}`}>{line}</div>)}</div>
        <form className="terminalForm" onSubmit={(event) => { event.preventDefault(); execute(command); setCommand(""); }}><span>root@reverse-lab:~#</span><input value={command} onChange={(event) => setCommand(event.target.value)} placeholder="binwalk ecu_brake_v2.bin" /></form>
      </div>
      <div className="terminalHints">{["file ecu_brake_v2.bin", "binwalk ecu_brake_v2.bin", "strings -a ecu_brake_v2.bin", "arm-none-eabi-objdump -d ecu_brake_v2.bin", "hexdump -C ecu_brake_v2.bin"].map((item) => <button key={item} onClick={() => execute(item)} type="button">{item}</button>)}</div>
      <div className="evidenceBar"><span>Preuves collectées : {evidence.length}/3</span><span>{evidence.join(" · ") || "Aucune"}</span><small>{evidence.length >= 3 ? `Flag prêt : ${lab.flagLabel}` : "Trouve .rodata, UART_BOOT_RECOVERY et la clé AES."}</small></div>
    </section>
  );
}
