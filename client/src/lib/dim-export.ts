/**
 * DIM (Destiny Item Manager) Export Utilities
 * 
 * Supports two export formats:
 * 1. Wishlist format (.txt) - For marking desired weapon rolls
 * 2. Loadout format (JSON) - For importing full loadouts into DIM
 */

// Destiny 2 item hashes for common weapons (simplified mapping)
// In production, these would come from the Bungie Manifest
const WEAPON_HASHES: Record<string, number> = {
  // Exotic Weapons
  'Outbreak Perfected': 400096939,
  'Witherhoard': 3913463509,
  "Izanagi's Burden": 3211806999,
  'The Lament': 3776129137,
  'Gjallarhorn': 1363886209,
  'Thorn': 3973202132,
  'Ace of Spades': 347366834,
  'The Last Word': 1364093401,
  'Hawkmoon': 3856705927,
  'Dead Man\'s Tale': 3654674561,
  'Vex Mythoclast': 4289226715,
  'Divinity': 4103414242,
  'Anarchy': 2220014607,
  'Xenophage': 1395261499,
  'Sleeper Simulant': 4036115577,
  'Whisper of the Worm': 1891561814,
  'Cloudstrike': 2272470786,
  'Tarrabah': 3110698812,
  'Collective Obligation': 3371017761,
  'Touch of Malice': 192937277,
  'Quicksilver Storm': 1757202961,
  
  // Legendary Weapons
  'Hung Jury SR4': 681067419,
  'Fatebringer': 2171478765,
  'Eyasluna': 235827225,
  'Palindrome': 3524313097,
  'Austringer': 2429822977,
  'Beloved': 4190932264,
  'Succession': 2990047042,
  'Found Verdict': 3197270240,
  'Corrective Measure': 471518543,
  'Hezen Vengeance': 4050645223,
  'Stormchaser': 3466221669,
  'Cataclysmic': 999767358,
  'Forbearance': 613334176,
  'Deliverance': 768621510,
  'Commemoration': 4230965989,
  'Posterity': 2742838701,
};

// Perk hashes (simplified - in production from Bungie Manifest)
const PERK_HASHES: Record<string, number> = {
  // Barrels
  'Arrowhead Brake': 839105230,
  'Corkscrew Rifling': 1047830412,
  'Chambered Compensator': 3661387068,
  'Extended Barrel': 1467527085,
  'Fluted Barrel': 1840239774,
  'Full Bore': 202670084,
  'Hammer-Forged Rifling': 3250034553,
  'Polygonal Rifling': 1392496348,
  'Smallbore': 1482024992,
  
  // Magazines
  'Accurized Rounds': 3142289711,
  'Appended Mag': 1087426260,
  'Extended Mag': 2420895100,
  'Flared Magwell': 3230963543,
  'Light Mag': 679225683,
  'Ricochet Rounds': 1885400500,
  'Tactical Mag': 106909392,
  'Alloy Magazine': 1431678320,
  
  // Traits
  'Rampage': 3425386926,
  'Kill Clip': 1015611457,
  'Outlaw': 1168162263,
  'Rapid Hit': 247725512,
  'Firefly': 3824105627,
  'Explosive Payload': 3038247973,
  'Vorpal Weapon': 1546637391,
  'Frenzy': 4104185692,
  'One For All': 4049631843,
  'Reconstruction': 1523832109,
  'Fourth Time\'s the Charm': 1354429876,
  'Triple Tap': 3400784728,
  'Firing Line': 1771339417,
  'Bait and Switch': 3078487919,
  'Surrounded': 3708227201,
  'Demolitionist': 3523296417,
  'Subsistence': 1820235745,
  'Overflow': 3643424744,
  'Auto-Loading Holster': 3300816228,
  'Snapshot Sights': 957782887,
  'Quickdraw': 706527188,
  'Opening Shot': 47981717,
  'Rangefinder': 2846385770,
  'Moving Target': 588594999,
  'Eye of the Storm': 699525795,
};

export interface WeaponRoll {
  name: string;
  type: string;
  rarity: 'exotic' | 'legendary';
  perks?: {
    barrel?: string;
    magazine?: string;
    perk1?: string;
    perk2?: string;
  };
}

export interface LoadoutBuild {
  name: string;
  activity: string;
  guardianClass: string;
  weapons: {
    kinetic?: WeaponRoll;
    energy?: WeaponRoll;
    power?: WeaponRoll;
  };
  exoticArmor?: string;
  stats: {
    mobility: number;
    resilience: number;
    recovery: number;
    discipline: number;
    intellect: number;
    strength: number;
  };
  mods: string[];
}

/**
 * Generate DIM Wishlist format string
 * Format: dimwishlist:item=HASH&perks=PERK1,PERK2,PERK3,PERK4#notes:NOTES
 */
export function generateWishlistEntry(weapon: WeaponRoll, notes?: string): string {
  const hash = WEAPON_HASHES[weapon.name];
  if (!hash) {
    // Return comment if weapon not found
    return `// ${weapon.name} - ${weapon.type} (${weapon.rarity}) - Hash not found`;
  }
  
  const perkHashes: number[] = [];
  if (weapon.perks) {
    if (weapon.perks.barrel && PERK_HASHES[weapon.perks.barrel]) {
      perkHashes.push(PERK_HASHES[weapon.perks.barrel]);
    }
    if (weapon.perks.magazine && PERK_HASHES[weapon.perks.magazine]) {
      perkHashes.push(PERK_HASHES[weapon.perks.magazine]);
    }
    if (weapon.perks.perk1 && PERK_HASHES[weapon.perks.perk1]) {
      perkHashes.push(PERK_HASHES[weapon.perks.perk1]);
    }
    if (weapon.perks.perk2 && PERK_HASHES[weapon.perks.perk2]) {
      perkHashes.push(PERK_HASHES[weapon.perks.perk2]);
    }
  }
  
  let entry = `dimwishlist:item=${hash}`;
  if (perkHashes.length > 0) {
    entry += `&perks=${perkHashes.join(',')}`;
  }
  if (notes) {
    entry += `#notes:${notes}`;
  }
  
  return entry;
}

/**
 * Generate full wishlist file content for a loadout
 */
export function generateWishlistFile(build: LoadoutBuild): string {
  const lines: string[] = [
    `// Vanguard Ops Loadout Wishlist`,
    `// Build: ${build.name}`,
    `// Activity: ${build.activity}`,
    `// Class: ${build.guardianClass}`,
    `// Generated: ${new Date().toISOString()}`,
    ``,
    `title:${build.name} - ${build.activity} (${build.guardianClass})`,
    `description:Optimized loadout for ${build.activity} activities. Generated by Vanguard Ops Loadout Optimizer.`,
    ``,
  ];
  
  // Add weapons
  if (build.weapons.kinetic) {
    lines.push(`// Kinetic Slot`);
    lines.push(generateWishlistEntry(
      build.weapons.kinetic, 
      `Kinetic - ${build.weapons.kinetic.type}`
    ));
    lines.push(``);
  }
  
  if (build.weapons.energy) {
    lines.push(`// Energy Slot`);
    lines.push(generateWishlistEntry(
      build.weapons.energy,
      `Energy - ${build.weapons.energy.type}`
    ));
    lines.push(``);
  }
  
  if (build.weapons.power) {
    lines.push(`// Power Slot`);
    lines.push(generateWishlistEntry(
      build.weapons.power,
      `Power - ${build.weapons.power.type}`
    ));
    lines.push(``);
  }
  
  return lines.join('\n');
}

/**
 * Generate DIM Loadout JSON format
 * This format can be imported directly into DIM
 */
export function generateDIMLoadoutJSON(build: LoadoutBuild): object {
  const loadout = {
    id: `vanguard-ops-${Date.now()}`,
    name: `${build.name} (${build.activity})`,
    classType: getClassType(build.guardianClass),
    clearSpace: false,
    equipped: [] as object[],
    unequipped: [] as object[],
    parameters: {
      mods: build.mods,
      assumeArmorMasterwork: 4,
      statConstraints: [
        { statHash: 2996146975, minTier: Math.floor(build.stats.mobility / 10) }, // Mobility
        { statHash: 392767087, minTier: Math.floor(build.stats.resilience / 10) }, // Resilience
        { statHash: 1943323491, minTier: Math.floor(build.stats.recovery / 10) }, // Recovery
        { statHash: 1735777505, minTier: Math.floor(build.stats.discipline / 10) }, // Discipline
        { statHash: 144602215, minTier: Math.floor(build.stats.intellect / 10) }, // Intellect
        { statHash: 4244567218, minTier: Math.floor(build.stats.strength / 10) }, // Strength
      ],
    },
    notes: `Generated by Vanguard Ops Loadout Optimizer for ${build.activity}`,
    createdAt: Date.now(),
    lastUpdatedAt: Date.now(),
  };
  
  // Add weapons to equipped
  if (build.weapons.kinetic && WEAPON_HASHES[build.weapons.kinetic.name]) {
    loadout.equipped.push({
      hash: WEAPON_HASHES[build.weapons.kinetic.name],
      socketOverrides: getSocketOverrides(build.weapons.kinetic),
    });
  }
  
  if (build.weapons.energy && WEAPON_HASHES[build.weapons.energy.name]) {
    loadout.equipped.push({
      hash: WEAPON_HASHES[build.weapons.energy.name],
      socketOverrides: getSocketOverrides(build.weapons.energy),
    });
  }
  
  if (build.weapons.power && WEAPON_HASHES[build.weapons.power.name]) {
    loadout.equipped.push({
      hash: WEAPON_HASHES[build.weapons.power.name],
      socketOverrides: getSocketOverrides(build.weapons.power),
    });
  }
  
  return loadout;
}

function getClassType(guardianClass: string): number {
  switch (guardianClass.toLowerCase()) {
    case 'titan': return 0;
    case 'hunter': return 1;
    case 'warlock': return 2;
    default: return 0;
  }
}

function getSocketOverrides(weapon: WeaponRoll): Record<number, number> {
  const overrides: Record<number, number> = {};
  
  if (weapon.perks) {
    // Socket indices: 0 = barrel, 1 = magazine, 2 = perk1, 3 = perk2
    if (weapon.perks.barrel && PERK_HASHES[weapon.perks.barrel]) {
      overrides[0] = PERK_HASHES[weapon.perks.barrel];
    }
    if (weapon.perks.magazine && PERK_HASHES[weapon.perks.magazine]) {
      overrides[1] = PERK_HASHES[weapon.perks.magazine];
    }
    if (weapon.perks.perk1 && PERK_HASHES[weapon.perks.perk1]) {
      overrides[2] = PERK_HASHES[weapon.perks.perk1];
    }
    if (weapon.perks.perk2 && PERK_HASHES[weapon.perks.perk2]) {
      overrides[3] = PERK_HASHES[weapon.perks.perk2];
    }
  }
  
  return overrides;
}

/**
 * Generate a shareable DIM loadout URL
 */
export function generateDIMShareURL(build: LoadoutBuild): string {
  const loadoutJSON = generateDIMLoadoutJSON(build);
  const encoded = btoa(JSON.stringify(loadoutJSON));
  return `https://app.destinyitemmanager.com/loadouts?loadout=${encoded}`;
}

/**
 * Download wishlist as .txt file
 */
export function downloadWishlist(build: LoadoutBuild): void {
  const content = generateWishlistFile(build);
  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `vanguard-ops-${build.name.toLowerCase().replace(/\s+/g, '-')}-wishlist.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Download loadout as JSON file
 */
export function downloadLoadoutJSON(build: LoadoutBuild): void {
  const loadout = generateDIMLoadoutJSON(build);
  const content = JSON.stringify(loadout, null, 2);
  const blob = new Blob([content], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `vanguard-ops-${build.name.toLowerCase().replace(/\s+/g, '-')}-loadout.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Copy wishlist to clipboard
 */
export async function copyWishlistToClipboard(build: LoadoutBuild): Promise<boolean> {
  try {
    const content = generateWishlistFile(build);
    await navigator.clipboard.writeText(content);
    return true;
  } catch {
    return false;
  }
}

/**
 * Copy DIM loadout JSON to clipboard
 */
export async function copyLoadoutJSONToClipboard(build: LoadoutBuild): Promise<boolean> {
  try {
    const loadout = generateDIMLoadoutJSON(build);
    await navigator.clipboard.writeText(JSON.stringify(loadout, null, 2));
    return true;
  } catch {
    return false;
  }
}
