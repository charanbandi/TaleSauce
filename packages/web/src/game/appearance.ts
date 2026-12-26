const cast = [
  { tint: 0x43a047, skin: "#ffc38a", hair: "#874025", hat: "#ffcc48", bg: "#ffedac", style: "straw" },
  { tint: 0x2196f3, skin: "#eab078", hair: "#242741", hat: "#3876f8", bg: "#c4e9ff", style: "tousled" },
  { tint: 0xef6c00, skin: "#bd6b43", hair: "#482322", hat: "#fb6426", bg: "#ffdac4", style: "cap" },
  { tint: 0x8e24aa, skin: "#ffba8c", hair: "#533060", hat: "#db71fa", bg: "#eddbff", style: "bun" },
  { tint: 0x119581, skin: "#b57450", hair: "#332033", hat: "#32d4a5", bg: "#c0f4e8", style: "bun" },
  { tint: 0xe7375b, skin: "#f8b890", hair: "#783321", hat: "#fa6068", bg: "#ffd6e0", style: "cap" },
];

export function appearanceFor(name: string, id: string) {
  const index = ["Willow", "Kai", "Rex", "Cass"].indexOf(name);
  let h = 0;
  for (const c of id) h = (Math.imul(31, h) + c.charCodeAt(0)) | 0;
  const a = cast[index < 0 ? Math.abs(h) % cast.length : index];
  return { ...a, shirt: "#" + a.tint.toString(16).padStart(6, "0") };
}

export function tintForAgent(name: string, id: string) {
  return appearanceFor(name, id).tint;
}
