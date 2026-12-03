const sourceMac = [0x02, 0, 0, 0, 0, 1];
const destinationMac = [0x02, 0, 0, 0, 0, 2];
const sourceIp = [192, 0, 2, 10];
const destinationIp = [198, 51, 100, 20];

export const ethernetObservations = [
  { number: 1, flow: "État de capteur", port: 15010, expectedVlan: 10, observedVlan: 10 },
  { number: 2, flow: "Journal de mesure", port: 15020, expectedVlan: 20, observedVlan: 30 },
  { number: 3, flow: "État de disponibilité", port: 15030, expectedVlan: 20, observedVlan: null },
] as const;

export function ethernetStatus({ expectedVlan, observedVlan }: (typeof ethernetObservations)[number]) {
  if (observedVlan === null) return "no_tag";
  return expectedVlan === observedVlan ? "matches" : "different";
}

export const ethernetExampleFields = [
  { name: "Destination", bytes: destinationMac, detail: "Adresse MAC de destination de la trame sur la liaison observée." },
  { name: "Source", bytes: sourceMac, detail: "Adresse MAC source inscrite dans la trame. Elle ne prouve pas l’identité de l’émetteur." },
  { name: "TPID", bytes: [0x81, 0], detail: "Le champ 0x8100 annonce le tag 802.1Q présent dans cette trame." },
  { name: "TCI", bytes: [0, ethernetObservations[0].observedVlan], detail: "Le TCI contient la priorité PCP sur 3 bits, le DEI sur 1 bit et le VID sur 12 bits. Ici PCP et DEI valent 0, et le VID vaut 10." },
  { name: "EtherType", bytes: [0x08, 0], detail: "L’EtherType interne est 0x0800. Il indique que la charge utile est un paquet IPv4." },
] as const;

export function formatEthernetBytes(bytes: readonly number[]) {
  return bytes.map((byte) => byte.toString(16).toUpperCase().padStart(2, "0")).join(" ");
}

function headerChecksum(bytes: readonly number[]) {
  let sum = 0;
  for (let i = 0; i < bytes.length; i += 2) {
    sum += (bytes[i] << 8) | bytes[i + 1];
    sum = (sum & 0xffff) + (sum >>> 16);
  }
  return (~sum) & 0xffff;
}

function makeDemoFrame(port: number, vlan: number | null) {
  const application = new TextEncoder().encode("AutoSecAcademy demo!");
  const udpLength = 8 + application.length;
  const ipLength = 20 + udpLength;
  const ip = [0x45, 0, ipLength >> 8, ipLength & 0xff, 0, 1, 0, 0, 64, 17, 0, 0, ...sourceIp, ...destinationIp];
  const checksum = headerChecksum(ip);
  ip[10] = checksum >> 8;
  ip[11] = checksum & 0xff;
  const udp = [0xc0, 0, port >> 8, port & 0xff, udpLength >> 8, udpLength & 0xff, 0, 0];
  const tag = vlan === null ? [] : [0x81, 0, vlan >> 8, vlan & 0xff];
  return Uint8Array.from([...destinationMac, ...sourceMac, ...tag, 0x08, 0, ...ip, ...udp, ...application]);
}

export function ethernetPcapDownload() {
  const frames = ethernetObservations.map(({ port, observedVlan }) => makeDemoFrame(port, observedVlan));
  const file = new Uint8Array(24 + frames.reduce((length, frame) => length + 16 + frame.length, 0));
  const view = new DataView(file.buffer);
  view.setUint32(0, 0xa1b2c3d4, true);
  view.setUint16(4, 2, true);
  view.setUint16(6, 4, true);
  view.setUint32(16, 65535, true);
  view.setUint32(20, 1, true); // LINKTYPE_ETHERNET
  let offset = 24;
  frames.forEach((frame, index) => {
    view.setUint32(offset + 4, (index + 1) * 1000, true);
    view.setUint32(offset + 8, frame.length, true);
    view.setUint32(offset + 12, frame.length, true);
    file.set(frame, offset + 16);
    offset += 16 + frame.length;
  });
  return `data:application/vnd.tcpdump.pcap;base64,${btoa(String.fromCharCode(...file))}`;
}
