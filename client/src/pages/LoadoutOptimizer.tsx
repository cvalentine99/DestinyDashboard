import { useAuth } from "@/_core/hooks/useAuth";
import { TricornLogo } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { useLocation } from "wouter";
import {
  Shield,
  Zap,
  Target,
  Flame,
  Snowflake,
  Wind,
  Swords,
  ChevronLeft,
  Save,
  RotateCcw,
  Sparkles,
  Crown,
  Crosshair,
  Heart,
  Copy,
  Check,
  Info,
  Star,
  Trash2,
  GitCompare,
  Plus,
  ChevronDown,
  ChevronUp,
  Loader2,
  X,
  Download,
  ExternalLink,
  FileText
} from "lucide-react";
import { useState, useEffect } from "react";
import Breadcrumbs from "@/components/Breadcrumbs";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import {
  downloadWishlist,
  downloadLoadoutJSON,
  copyWishlistToClipboard,
  generateDIMShareURL,
  type LoadoutBuild,
  type WeaponRoll
} from "@/lib/dim-export";

// Activity Types
const ACTIVITIES = [
  { id: "pve", name: "PvE", icon: Target, description: "Strikes, Lost Sectors, Patrols", color: "#4ADE80" },
  { id: "pvp", name: "PvP", icon: Crosshair, description: "Crucible, Trials, Iron Banner", color: "#EF4444" },
  { id: "raid", name: "Raids", icon: Crown, description: "End-game PvE content", color: "#A855F7" },
  { id: "gambit", name: "Gambit", icon: Swords, description: "PvEvP hybrid mode", color: "#22C55E" },
  { id: "dungeon", name: "Dungeons", icon: Shield, description: "3-player end-game", color: "#F59E0B" },
  { id: "gm", name: "Grandmaster", icon: Flame, description: "Nightfall: Grandmaster", color: "#DC2626" },
];

// Armor Stats
const ARMOR_STATS = [
  { id: "mobility", name: "Mobility", icon: Wind, color: "#60A5FA", description: "Movement speed, jump height" },
  { id: "resilience", name: "Resilience", icon: Shield, color: "#EF4444", description: "Shield capacity, damage resistance" },
  { id: "recovery", name: "Recovery", icon: Heart, color: "#4ADE80", description: "Health regeneration speed" },
  { id: "discipline", name: "Discipline", icon: Zap, color: "#A855F7", description: "Grenade cooldown" },
  { id: "intellect", name: "Intellect", icon: Sparkles, color: "#FBBF24", description: "Super cooldown" },
  { id: "strength", name: "Strength", icon: Swords, color: "#F97316", description: "Melee cooldown" },
];

// Weapon Archetypes by slot with perks
const WEAPON_RECOMMENDATIONS: Record<string, {
  kinetic: Array<{ name: string; type: string; tier: string; reason: string; perks: { barrel: string[]; magazine: string[]; perk1: string[]; perk2: string[] } }>;
  energy: Array<{ name: string; type: string; tier: string; reason: string; perks: { barrel: string[]; magazine: string[]; perk1: string[]; perk2: string[] } }>;
  power: Array<{ name: string; type: string; tier: string; reason: string; perks: { barrel: string[]; magazine: string[]; perk1: string[]; perk2: string[] } }>;
}> = {
  pve: {
    kinetic: [
      { name: "Outbreak Perfected", type: "Pulse Rifle", tier: "exotic", reason: "Add-clear with nanites", perks: { barrel: ["Chambered Compensator"], magazine: ["Outlaw"], perk1: ["The Corruption Spreads"], perk2: ["Parasitism"] } },
      { name: "Witherhoard", type: "Grenade Launcher", tier: "exotic", reason: "Area denial, boss DPS", perks: { barrel: ["Volatile Launch"], magazine: ["Blinding Grenades"], perk1: ["Primeval's Torment"], perk2: ["Break the Bank"] } },
      { name: "Izanagi's Burden", type: "Sniper Rifle", tier: "exotic", reason: "Burst damage", perks: { barrel: ["Chambered Compensator"], magazine: ["Accurized Rounds"], perk1: ["Honed Edge"], perk2: ["No Distractions"] } },
      { name: "Hung Jury SR4", type: "Scout Rifle", tier: "legendary", reason: "Consistent add-clear", perks: { barrel: ["Arrowhead Brake", "Hammer-Forged"], magazine: ["Tactical Mag", "Appended Mag"], perk1: ["Rapid Hit", "Triple Tap"], perk2: ["Firefly", "Explosive Payload"] } },
    ],
    energy: [
      { name: "Sunshot", type: "Hand Cannon", tier: "exotic", reason: "Explosive add-clear", perks: { barrel: ["Chambered Compensator"], magazine: ["Accurized Rounds"], perk1: ["Sun Blast"], perk2: ["Sunburn"] } },
      { name: "Riskrunner", type: "SMG", tier: "exotic", reason: "Arc damage resistance", perks: { barrel: ["Polygonal Rifling"], magazine: ["Extended Mag"], perk1: ["Arc Conductor"], perk2: ["Superconductor"] } },
      { name: "Trinity Ghoul", type: "Bow", tier: "exotic", reason: "Chain lightning add-clear", perks: { barrel: ["Natural String"], magazine: ["Compact Arrow Shaft"], perk1: ["Split Electron"], perk2: ["Lightning Rod"] } },
      { name: "Forbearance", type: "Grenade Launcher", tier: "legendary", reason: "Wave frame add-clear", perks: { barrel: ["Quick Launch", "Volatile Launch"], magazine: ["High-Velocity Rounds"], perk1: ["Ambitious Assassin", "Auto-Loading"], perk2: ["Chain Reaction"] } },
    ],
    power: [
      { name: "Gjallarhorn", type: "Rocket Launcher", tier: "exotic", reason: "Boss DPS, Wolfpack rounds", perks: { barrel: ["Confined Launch"], magazine: ["High-Velocity Rounds"], perk1: ["Pack Hunter"], perk2: ["Wolfpack Rounds"] } },
      { name: "Lament", type: "Sword", tier: "exotic", reason: "Sustained DPS, anti-barrier", perks: { barrel: ["Jagged Edge"], magazine: ["Swordmaster's Guard"], perk1: ["Banshee's Wail"], perk2: ["Revved Consumption"] } },
      { name: "Xenophage", type: "Machine Gun", tier: "exotic", reason: "Consistent damage", perks: { barrel: ["Hammer-Forged Rifling"], magazine: ["Extended Mag"], perk1: ["Pyrotoxin Rounds"], perk2: ["Rangefinder"] } },
      { name: "Cataclysmic", type: "Linear Fusion", tier: "legendary", reason: "Sustained DPS", perks: { barrel: ["Arrowhead Brake", "Fluted Barrel"], magazine: ["Enhanced Battery"], perk1: ["Fourth Time's the Charm"], perk2: ["Bait and Switch", "Focused Fury"] } },
    ],
  },
  pvp: {
    kinetic: [
      { name: "Ace of Spades", type: "Hand Cannon", tier: "exotic", reason: "Memento Mori damage", perks: { barrel: ["Corkscrew Rifling"], magazine: ["High-Caliber Rounds"], perk1: ["Memento Mori"], perk2: ["Firefly"] } },
      { name: "MIDA Multi-Tool", type: "Scout Rifle", tier: "exotic", reason: "Radar while ADS", perks: { barrel: ["Corkscrew Rifling"], magazine: ["High-Caliber Rounds"], perk1: ["MIDA Radar"], perk2: ["Hair Trigger"] } },
      { name: "The Messenger", type: "Pulse Rifle", tier: "legendary", reason: "Two-burst potential", perks: { barrel: ["Arrowhead Brake", "Chambered Compensator"], magazine: ["Ricochet Rounds"], perk1: ["Rapid Hit", "Outlaw"], perk2: ["Desperado", "Kill Clip"] } },
      { name: "Rose", type: "Hand Cannon", tier: "legendary", reason: "Crisp handling", perks: { barrel: ["Smallbore", "Hammer-Forged"], magazine: ["Accurized Rounds"], perk1: ["Snapshot Sights"], perk2: ["Eye of the Storm", "Rangefinder"] } },
    ],
    energy: [
      { name: "The Last Word", type: "Hand Cannon", tier: "exotic", reason: "Close range dominance", perks: { barrel: ["Polygonal Rifling"], magazine: ["Accurized Rounds"], perk1: ["Fan Fire"], perk2: ["Hip-Fire Grip"] } },
      { name: "Jotunn", type: "Fusion Rifle", tier: "exotic", reason: "Tracking projectile", perks: { barrel: ["Confined Launch"], magazine: ["Liquid Coils"], perk1: ["Charge Shot"], perk2: ["Toaster"] } },
      { name: "Beloved", type: "Sniper Rifle", tier: "legendary", reason: "Quickdraw, snapshot", perks: { barrel: ["Fluted Barrel", "Hammer-Forged"], magazine: ["Accurized Rounds"], perk1: ["Quickdraw", "Snapshot"], perk2: ["Moving Target", "No Distractions"] } },
      { name: "Matador 64", type: "Shotgun", tier: "legendary", reason: "Aggressive frame", perks: { barrel: ["Full Choke", "Rifled Barrel"], magazine: ["Accurized Rounds"], perk1: ["Slideshot", "Perpetual Motion"], perk2: ["Opening Shot", "Rangefinder"] } },
    ],
    power: [
      { name: "Truth", type: "Rocket Launcher", tier: "exotic", reason: "Aggressive tracking", perks: { barrel: ["Volatile Launch"], magazine: ["Grenades and Horseshoes"], perk1: ["Prototype Trueseeker"], perk2: ["Grenades and Horseshoes"] } },
      { name: "Wardcliff Coil", type: "Rocket Launcher", tier: "exotic", reason: "Multi-kill potential", perks: { barrel: ["Volatile Launch"], magazine: ["Extended Mag"], perk1: ["Mad Scientist"], perk2: ["Mechanized Autoloader"] } },
      { name: "Hammerhead", type: "Machine Gun", tier: "legendary", reason: "Range and stability", perks: { barrel: ["Polygonal Rifling", "Hammer-Forged"], magazine: ["Ricochet Rounds"], perk1: ["Feeding Frenzy", "Dynamic Sway"], perk2: ["Rampage", "Kill Clip"] } },
      { name: "Commemoration", type: "Machine Gun", tier: "legendary", reason: "Raid MG excellence", perks: { barrel: ["Arrowhead Brake"], magazine: ["Ricochet Rounds"], perk1: ["Reconstruction"], perk2: ["Rampage", "Killing Tally"] } },
    ],
  },
  raid: {
    kinetic: [
      { name: "Izanagi's Burden", type: "Sniper Rifle", tier: "exotic", reason: "Honed Edge burst", perks: { barrel: ["Chambered Compensator"], magazine: ["Accurized Rounds"], perk1: ["Honed Edge"], perk2: ["No Distractions"] } },
      { name: "Witherhoard", type: "Grenade Launcher", tier: "exotic", reason: "Passive DPS", perks: { barrel: ["Volatile Launch"], magazine: ["Blinding Grenades"], perk1: ["Primeval's Torment"], perk2: ["Break the Bank"] } },
      { name: "Arbalest", type: "Linear Fusion", tier: "exotic", reason: "Anti-barrier, match game", perks: { barrel: ["Extended Barrel"], magazine: ["Projection Fuse"], perk1: ["Compounding Force"], perk2: ["Disruption Break"] } },
      { name: "Succession", type: "Sniper Rifle", tier: "legendary", reason: "Reconstruction sniper", perks: { barrel: ["Arrowhead Brake", "Fluted Barrel"], magazine: ["Tactical Mag"], perk1: ["Reconstruction"], perk2: ["Vorpal Weapon", "Recombination"] } },
    ],
    energy: [
      { name: "Divinity", type: "Trace Rifle", tier: "exotic", reason: "Debuff, crit spot", perks: { barrel: ["Chambered Compensator"], magazine: ["Battery"], perk1: ["Judgment"], perk2: ["Penance"] } },
      { name: "Cloudstrike", type: "Sniper Rifle", tier: "exotic", reason: "Lightning strikes", perks: { barrel: ["Hammer-Forged Rifling"], magazine: ["Accurized Rounds"], perk1: ["Stormbringer"], perk2: ["Mortal Polarity"] } },
      { name: "Forbearance", type: "Grenade Launcher", tier: "legendary", reason: "Wave frame add-clear", perks: { barrel: ["Quick Launch", "Volatile Launch"], magazine: ["High-Velocity Rounds"], perk1: ["Ambitious Assassin"], perk2: ["Chain Reaction"] } },
      { name: "Stormchaser", type: "Linear Fusion", tier: "legendary", reason: "Triple burst DPS", perks: { barrel: ["Arrowhead Brake"], magazine: ["Enhanced Battery"], perk1: ["Clown Cartridge", "Rapid Hit"], perk2: ["Firing Line", "Vorpal"] } },
    ],
    power: [
      { name: "Gjallarhorn", type: "Rocket Launcher", tier: "exotic", reason: "Team DPS boost", perks: { barrel: ["Confined Launch"], magazine: ["High-Velocity Rounds"], perk1: ["Pack Hunter"], perk2: ["Wolfpack Rounds"] } },
      { name: "Sleeper Simulant", type: "Linear Fusion", tier: "exotic", reason: "Precision DPS", perks: { barrel: ["Extended Barrel"], magazine: ["Ionized Battery"], perk1: ["Dornröschen"], perk2: ["Moving Target"] } },
      { name: "Cataclysmic", type: "Linear Fusion", tier: "legendary", reason: "Fourth Time's the Charm", perks: { barrel: ["Arrowhead Brake"], magazine: ["Enhanced Battery"], perk1: ["Fourth Time's the Charm"], perk2: ["Bait and Switch"] } },
      { name: "Apex Predator", type: "Rocket Launcher", tier: "legendary", reason: "Raid rocket", perks: { barrel: ["Quick Launch"], magazine: ["Impact Casing"], perk1: ["Reconstruction"], perk2: ["Bait and Switch"] } },
    ],
  },
  gambit: {
    kinetic: [
      { name: "Malfeasance", type: "Hand Cannon", tier: "exotic", reason: "Taken damage bonus", perks: { barrel: ["Corkscrew Rifling"], magazine: ["Accurized Rounds"], perk1: ["Explosive Shadow"], perk2: ["Taken Predator"] } },
      { name: "Witherhoard", type: "Grenade Launcher", tier: "exotic", reason: "Bank denial", perks: { barrel: ["Volatile Launch"], magazine: ["Blinding Grenades"], perk1: ["Primeval's Torment"], perk2: ["Break the Bank"] } },
      { name: "Outbreak Perfected", type: "Pulse Rifle", tier: "exotic", reason: "Primeval DPS", perks: { barrel: ["Chambered Compensator"], magazine: ["Outlaw"], perk1: ["The Corruption Spreads"], perk2: ["Parasitism"] } },
      { name: "Herod-C", type: "Auto Rifle", tier: "legendary", reason: "Mote collecting", perks: { barrel: ["Arrowhead Brake"], magazine: ["Ricochet Rounds"], perk1: ["Subsistence"], perk2: ["One for All", "Frenzy"] } },
    ],
    energy: [
      { name: "Jotunn", type: "Fusion Rifle", tier: "exotic", reason: "Invader kills", perks: { barrel: ["Confined Launch"], magazine: ["Liquid Coils"], perk1: ["Charge Shot"], perk2: ["Toaster"] } },
      { name: "Eriana's Vow", type: "Hand Cannon", tier: "exotic", reason: "Anti-barrier, range", perks: { barrel: ["Hammer-Forged Rifling"], magazine: ["Accurized Rounds"], perk1: ["Looks Can Kill"], perk2: ["Death at First Glance"] } },
      { name: "Riskrunner", type: "SMG", tier: "exotic", reason: "Fallen resistance", perks: { barrel: ["Polygonal Rifling"], magazine: ["Extended Mag"], perk1: ["Arc Conductor"], perk2: ["Superconductor"] } },
      { name: "Deliverance", type: "Fusion Rifle", tier: "legendary", reason: "Stasis fusion", perks: { barrel: ["Arrowhead Brake"], magazine: ["Accelerated Coils"], perk1: ["Perpetual Motion"], perk2: ["Chill Clip", "Vorpal"] } },
    ],
    power: [
      { name: "Eyes of Tomorrow", type: "Rocket Launcher", tier: "exotic", reason: "Multi-target tracking", perks: { barrel: ["Volatile Launch"], magazine: ["Alloy Casing"], perk1: ["Adaptive Ordnance"], perk2: ["Eyes on All"] } },
      { name: "Xenophage", type: "Machine Gun", tier: "exotic", reason: "Invader shutdown", perks: { barrel: ["Hammer-Forged Rifling"], magazine: ["Extended Mag"], perk1: ["Pyrotoxin Rounds"], perk2: ["Rangefinder"] } },
      { name: "Truth", type: "Rocket Launcher", tier: "exotic", reason: "Invader hunting", perks: { barrel: ["Volatile Launch"], magazine: ["Grenades and Horseshoes"], perk1: ["Prototype Trueseeker"], perk2: ["Grenades and Horseshoes"] } },
      { name: "Commemoration", type: "Machine Gun", tier: "legendary", reason: "Primeval DPS", perks: { barrel: ["Arrowhead Brake"], magazine: ["Ricochet Rounds"], perk1: ["Reconstruction"], perk2: ["Rampage"] } },
    ],
  },
  dungeon: {
    kinetic: [
      { name: "Witherhoard", type: "Grenade Launcher", tier: "exotic", reason: "Solo survivability", perks: { barrel: ["Volatile Launch"], magazine: ["Blinding Grenades"], perk1: ["Primeval's Torment"], perk2: ["Break the Bank"] } },
      { name: "Osteo Striga", type: "SMG", tier: "exotic", reason: "Poison add-clear", perks: { barrel: ["Corkscrew Rifling"], magazine: ["Extended Mag"], perk1: ["Screaming Swarm"], perk2: ["Toxic Overload"] } },
      { name: "Arbalest", type: "Linear Fusion", tier: "exotic", reason: "Shield breaking", perks: { barrel: ["Extended Barrel"], magazine: ["Projection Fuse"], perk1: ["Compounding Force"], perk2: ["Disruption Break"] } },
      { name: "Kinetic Tremors", type: "Machine Gun", tier: "legendary", reason: "Add-clear king", perks: { barrel: ["Arrowhead Brake"], magazine: ["Extended Mag"], perk1: ["Reconstruction"], perk2: ["Target Lock"] } },
    ],
    energy: [
      { name: "Trinity Ghoul", type: "Bow", tier: "exotic", reason: "Chain lightning", perks: { barrel: ["Natural String"], magazine: ["Compact Arrow Shaft"], perk1: ["Split Electron"], perk2: ["Lightning Rod"] } },
      { name: "Riskrunner", type: "SMG", tier: "exotic", reason: "Arc resistance", perks: { barrel: ["Polygonal Rifling"], magazine: ["Extended Mag"], perk1: ["Arc Conductor"], perk2: ["Superconductor"] } },
      { name: "Ager's Scepter", type: "Trace Rifle", tier: "exotic", reason: "Stasis synergy", perks: { barrel: ["Chambered Compensator"], magazine: ["Particle Repeater"], perk1: ["Ager's Call"], perk2: ["Will Given Form"] } },
      { name: "Forbearance", type: "Grenade Launcher", tier: "legendary", reason: "Wave frame", perks: { barrel: ["Quick Launch"], magazine: ["High-Velocity Rounds"], perk1: ["Ambitious Assassin"], perk2: ["Chain Reaction"] } },
    ],
    power: [
      { name: "Gjallarhorn", type: "Rocket Launcher", tier: "exotic", reason: "Boss burst", perks: { barrel: ["Confined Launch"], magazine: ["High-Velocity Rounds"], perk1: ["Pack Hunter"], perk2: ["Wolfpack Rounds"] } },
      { name: "Lament", type: "Sword", tier: "exotic", reason: "Healing on hit", perks: { barrel: ["Jagged Edge"], magazine: ["Swordmaster's Guard"], perk1: ["Banshee's Wail"], perk2: ["Revved Consumption"] } },
      { name: "Parasite", type: "Grenade Launcher", tier: "exotic", reason: "Nuke damage", perks: { barrel: ["Volatile Launch"], magazine: ["Spike Grenades"], perk1: ["Worm's Hunger"], perk2: ["Worm Byproduct"] } },
      { name: "Taipan-4FR", type: "Linear Fusion", tier: "legendary", reason: "Craftable LFR", perks: { barrel: ["Arrowhead Brake"], magazine: ["Enhanced Battery"], perk1: ["Triple Tap"], perk2: ["Firing Line"] } },
    ],
  },
  gm: {
    kinetic: [
      { name: "Arbalest", type: "Linear Fusion", tier: "exotic", reason: "Match game essential", perks: { barrel: ["Extended Barrel"], magazine: ["Projection Fuse"], perk1: ["Compounding Force"], perk2: ["Disruption Break"] } },
      { name: "Izanagi's Burden", type: "Sniper Rifle", tier: "exotic", reason: "Champion burst", perks: { barrel: ["Chambered Compensator"], magazine: ["Accurized Rounds"], perk1: ["Honed Edge"], perk2: ["No Distractions"] } },
      { name: "Wish-Ender", type: "Bow", tier: "exotic", reason: "Anti-barrier, wall hacks", perks: { barrel: ["Natural String"], magazine: ["Compact Arrow Shaft"], perk1: ["Queen's Wrath"], perk2: ["Broadhead"] } },
      { name: "Succession", type: "Sniper Rifle", tier: "legendary", reason: "Reconstruction", perks: { barrel: ["Arrowhead Brake"], magazine: ["Tactical Mag"], perk1: ["Reconstruction"], perk2: ["Vorpal Weapon"] } },
    ],
    energy: [
      { name: "Divinity", type: "Trace Rifle", tier: "exotic", reason: "Team debuff", perks: { barrel: ["Chambered Compensator"], magazine: ["Battery"], perk1: ["Judgment"], perk2: ["Penance"] } },
      { name: "Eriana's Vow", type: "Hand Cannon", tier: "exotic", reason: "Anti-barrier range", perks: { barrel: ["Hammer-Forged Rifling"], magazine: ["Accurized Rounds"], perk1: ["Looks Can Kill"], perk2: ["Death at First Glance"] } },
      { name: "Le Monarque", type: "Bow", tier: "exotic", reason: "Overload, poison", perks: { barrel: ["Polymer String"], magazine: ["Fiberglass Arrow Shaft"], perk1: ["Poison Arrows"], perk2: ["Snapshot Sights"] } },
      { name: "Stormchaser", type: "Linear Fusion", tier: "legendary", reason: "Champion DPS", perks: { barrel: ["Arrowhead Brake"], magazine: ["Enhanced Battery"], perk1: ["Clown Cartridge"], perk2: ["Firing Line"] } },
    ],
    power: [
      { name: "Gjallarhorn", type: "Rocket Launcher", tier: "exotic", reason: "Champion burst", perks: { barrel: ["Confined Launch"], magazine: ["High-Velocity Rounds"], perk1: ["Pack Hunter"], perk2: ["Wolfpack Rounds"] } },
      { name: "Anarchy", type: "Grenade Launcher", tier: "exotic", reason: "Passive DPS", perks: { barrel: ["Volatile Launch"], magazine: ["Spike Grenades"], perk1: ["Arc Traps"], perk2: ["Genesis"] } },
      { name: "Thunderlord", type: "Machine Gun", tier: "exotic", reason: "Overload, add-clear", perks: { barrel: ["Polygonal Rifling"], magazine: ["Extended Mag"], perk1: ["Reign Havoc"], perk2: ["Lightning Rounds"] } },
      { name: "Hothead", type: "Rocket Launcher", tier: "legendary", reason: "Craftable rocket", perks: { barrel: ["Quick Launch"], magazine: ["Impact Casing"], perk1: ["Field Prep", "Tracking"], perk2: ["Explosive Light", "Vorpal"] } },
    ],
  },
};

// Exotic Armor Recommendations by class and activity
const EXOTIC_ARMOR: Record<string, Record<string, Array<{ name: string; slot: string; description: string; synergy: string }>>> = {
  titan: {
    pve: [
      { name: "Cuirass of the Falling Star", slot: "Chest", description: "Thundercrash damage boost", synergy: "Arc 3.0 builds" },
      { name: "Heart of Inmost Light", slot: "Chest", description: "Ability regen on ability use", synergy: "Any subclass" },
      { name: "Synthoceps", slot: "Arms", description: "Melee damage in crowds", synergy: "Melee builds" },
      { name: "Loreley Splendor", slot: "Helmet", description: "Sunspot on critical health", synergy: "Solar survivability" },
    ],
    pvp: [
      { name: "One-Eyed Mask", slot: "Helmet", description: "Track and heal on kill", synergy: "Aggressive play" },
      { name: "Dunemarchers", slot: "Legs", description: "Sprint speed, chain damage", synergy: "Shotgun rushing" },
      { name: "Antaeus Wards", slot: "Legs", description: "Reflect projectiles while sliding", synergy: "Slide shotgun" },
      { name: "Peacekeepers", slot: "Legs", description: "SMG handling and reload", synergy: "SMG builds" },
    ],
    raid: [
      { name: "Helm of Saint-14", slot: "Helmet", description: "Blinding Ward of Dawn", synergy: "Support Sentinel" },
      { name: "Cuirass of the Falling Star", slot: "Chest", description: "Thundercrash burst", synergy: "Boss DPS" },
      { name: "Phoenix Cradle", slot: "Legs", description: "Extended Sunspots for team", synergy: "Solar support" },
      { name: "Ursa Furiosa", slot: "Arms", description: "Super regen on blocked damage", synergy: "Banner Shield" },
    ],
    gambit: [
      { name: "Dunemarchers", slot: "Legs", description: "Chain lightning on melee", synergy: "Invading" },
      { name: "Actium War Rig", slot: "Chest", description: "Auto rifle ammo regen", synergy: "Sweet Business" },
      { name: "Armamentarium", slot: "Chest", description: "Extra grenade", synergy: "Grenade builds" },
      { name: "Synthoceps", slot: "Arms", description: "Surrounded melee damage", synergy: "Primeval DPS" },
    ],
    dungeon: [
      { name: "Loreley Splendor", slot: "Helmet", description: "Sunspot healing", synergy: "Solo survivability" },
      { name: "Heart of Inmost Light", slot: "Chest", description: "Ability uptime", synergy: "Any subclass" },
      { name: "Hallowfire Heart", slot: "Chest", description: "Ability regen with full Super", synergy: "Solar grenade spam" },
      { name: "Crest of Alpha Lupi", slot: "Chest", description: "Healing on Barricade", synergy: "Solo healing" },
    ],
    gm: [
      { name: "Ursa Furiosa", slot: "Arms", description: "Super regen on blocked damage", synergy: "Banner Shield support" },
      { name: "Heart of Inmost Light", slot: "Chest", description: "Ability uptime", synergy: "Grenade spam" },
      { name: "Helm of Saint-14", slot: "Helmet", description: "Blinding bubble", synergy: "Safe revives" },
      { name: "Hoarfrost-Z", slot: "Chest", description: "Stasis crystal barricade", synergy: "Stasis crowd control" },
    ],
  },
  hunter: {
    pve: [
      { name: "Orpheus Rig", slot: "Legs", description: "Super regen on Tether hits", synergy: "Nightstalker" },
      { name: "Star-Eater Scales", slot: "Legs", description: "Super damage boost", synergy: "Any super" },
      { name: "Gyrfalcon's Hauberk", slot: "Chest", description: "Volatile rounds on invis", synergy: "Void 3.0" },
      { name: "Assassin's Cowl", slot: "Helmet", description: "Invis and heal on finisher", synergy: "Survivability" },
    ],
    pvp: [
      { name: "Wormhusk Crown", slot: "Helmet", description: "Heal on dodge", synergy: "Aggressive play" },
      { name: "Stompees", slot: "Legs", description: "Enhanced mobility", synergy: "Movement" },
      { name: "Dragon's Shadow", slot: "Chest", description: "Handling and reload on dodge", synergy: "Weapon swapping" },
      { name: "Gemini Jester", slot: "Legs", description: "Disorient enemies on dodge", synergy: "Close quarters" },
    ],
    raid: [
      { name: "Orpheus Rig", slot: "Legs", description: "Tether super regen", synergy: "Add control" },
      { name: "Star-Eater Scales", slot: "Legs", description: "Super damage", synergy: "Boss DPS" },
      { name: "Celestial Nighthawk", slot: "Helmet", description: "One-shot Golden Gun", synergy: "Burst DPS" },
      { name: "Gyrfalcon's Hauberk", slot: "Chest", description: "Team volatile rounds", synergy: "Void support" },
    ],
    gambit: [
      { name: "Celestial Nighthawk", slot: "Helmet", description: "One-shot Golden Gun", synergy: "Primeval burst" },
      { name: "Stompees", slot: "Legs", description: "Mobility for invading", synergy: "Invader" },
      { name: "Gyrfalcon's Hauberk", slot: "Chest", description: "Volatile rounds", synergy: "Add-clear" },
      { name: "Assassin's Cowl", slot: "Helmet", description: "Invis on finisher", synergy: "Survivability" },
    ],
    dungeon: [
      { name: "Assassin's Cowl", slot: "Helmet", description: "Invis and heal", synergy: "Solo survivability" },
      { name: "Omnioculus", slot: "Chest", description: "Damage resist while invis", synergy: "Void survivability" },
      { name: "Gyrfalcon's Hauberk", slot: "Chest", description: "Volatile on invis exit", synergy: "Void DPS" },
      { name: "Wormhusk Crown", slot: "Helmet", description: "Heal on dodge", synergy: "Emergency healing" },
    ],
    gm: [
      { name: "Omnioculus", slot: "Chest", description: "Team invis, damage resist", synergy: "Safe revives" },
      { name: "Aeon Swift", slot: "Arms", description: "Heavy ammo on finisher", synergy: "Team ammo economy" },
      { name: "Assassin's Cowl", slot: "Helmet", description: "Invis on finisher", synergy: "Safe finishers" },
      { name: "Gyrfalcon's Hauberk", slot: "Chest", description: "Volatile rounds", synergy: "Champion DPS" },
    ],
  },
  warlock: {
    pve: [
      { name: "Nezarec's Sin", slot: "Helmet", description: "Void kill ability regen", synergy: "Void 3.0" },
      { name: "Contraverse Hold", slot: "Arms", description: "Charged grenade damage resist", synergy: "Void grenades" },
      { name: "Sunbracers", slot: "Arms", description: "Extended Solar grenades", synergy: "Solar grenade spam" },
      { name: "Osmiomancy Gloves", slot: "Arms", description: "Extra Coldsnap, tracking", synergy: "Stasis" },
    ],
    pvp: [
      { name: "Ophidian Aspect", slot: "Arms", description: "Weapon handling and reach", synergy: "All weapons" },
      { name: "Transversive Steps", slot: "Legs", description: "Sprint speed, auto-reload", synergy: "Movement" },
      { name: "Astrocyte Verse", slot: "Helmet", description: "Enhanced Blink", synergy: "Voidwalker" },
      { name: "Getaway Artist", slot: "Arms", description: "Sentient Arc Soul", synergy: "Stormcaller" },
    ],
    raid: [
      { name: "Phoenix Protocol", slot: "Chest", description: "Well of Radiance regen", synergy: "Support Dawnblade" },
      { name: "Lunafaction Boots", slot: "Legs", description: "Auto-reload in Well/Rift", synergy: "Team DPS" },
      { name: "Nezarec's Sin", slot: "Helmet", description: "Void ability regen", synergy: "Void support" },
      { name: "Starfire Protocol", slot: "Chest", description: "Fusion grenade regen", synergy: "Grenade DPS" },
    ],
    gambit: [
      { name: "Nezarec's Sin", slot: "Helmet", description: "Void ability regen", synergy: "Add-clear" },
      { name: "Contraverse Hold", slot: "Arms", description: "Grenade damage", synergy: "Void grenades" },
      { name: "Crown of Tempests", slot: "Helmet", description: "Arc ability regen", synergy: "Stormcaller" },
      { name: "Starfire Protocol", slot: "Chest", description: "Fusion grenade spam", synergy: "Primeval DPS" },
    ],
    dungeon: [
      { name: "Nezarec's Sin", slot: "Helmet", description: "Devour uptime", synergy: "Void survivability" },
      { name: "Karnstein Armlets", slot: "Arms", description: "Heal on melee kill", synergy: "Melee builds" },
      { name: "Starfire Protocol", slot: "Chest", description: "Fusion grenade DPS", synergy: "Boss damage" },
      { name: "Secant Filaments", slot: "Legs", description: "Devour on Empowering Rift", synergy: "Void sustain" },
    ],
    gm: [
      { name: "Phoenix Protocol", slot: "Chest", description: "Well uptime", synergy: "Team support" },
      { name: "Aeon Soul", slot: "Arms", description: "Heavy ammo on finisher", synergy: "Team economy" },
      { name: "Osmiomancy Gloves", slot: "Arms", description: "Stasis crowd control", synergy: "Shadebinder" },
      { name: "Contraverse Hold", slot: "Arms", description: "Grenade spam", synergy: "Voidwalker" },
    ],
  },
};

// Mod Recommendations
const MOD_RECOMMENDATIONS: Record<string, string[]> = {
  pve: ["Recuperation", "Innervation", "Absolution", "Bomber", "Distribution"],
  pvp: ["Unflinching", "Targeting", "Dexterity", "Scavenger", "Reserves"],
  raid: ["Ammo Finder", "Reserves", "Scavenger", "Resistance", "Recovery"],
  gambit: ["Invader Tracker", "Collector", "Reaper", "Sentry", "Taken Spec"],
  dungeon: ["Recuperation", "Protective Light", "Well of Life", "Elemental Charge", "High-Energy Fire"],
  gm: ["Champion Mods", "Resistance", "Reserves", "Finisher Mods", "Ammo Finder"],
};

// Subclass Recommendations
const SUBCLASS_RECOMMENDATIONS: Record<string, Array<{ class: string; subclass: string; aspect: string; reason: string }>> = {
  pve: [
    { class: "Titan", subclass: "Sunbreaker", aspect: "Sol Invictus", reason: "Sunspots for healing" },
    { class: "Hunter", subclass: "Nightstalker", aspect: "Stylish Executioner", reason: "Invisibility loop" },
    { class: "Warlock", subclass: "Voidwalker", aspect: "Child of the Old Gods", reason: "Devour sustain" },
  ],
  pvp: [
    { class: "Titan", subclass: "Striker", aspect: "Knockout", reason: "One-shot melee potential" },
    { class: "Hunter", subclass: "Gunslinger", aspect: "On Your Mark", reason: "Handling and reload" },
    { class: "Warlock", subclass: "Dawnblade", aspect: "Heat Rises", reason: "Aerial dominance" },
  ],
  raid: [
    { class: "Titan", subclass: "Sentinel", aspect: "Bastion", reason: "Ward of Dawn buff" },
    { class: "Hunter", subclass: "Nightstalker", aspect: "Vanishing Step", reason: "Tether debuff" },
    { class: "Warlock", subclass: "Dawnblade", aspect: "Touch of Flame", reason: "Well of Radiance" },
  ],
  gambit: [
    { class: "Titan", subclass: "Sunbreaker", aspect: "Roaring Flames", reason: "Hammer throw invades" },
    { class: "Hunter", subclass: "Gunslinger", aspect: "Knock 'Em Down", reason: "Golden Gun invades" },
    { class: "Warlock", subclass: "Stormcaller", aspect: "Arc Soul", reason: "Add-clear support" },
  ],
  dungeon: [
    { class: "Titan", subclass: "Sunbreaker", aspect: "Sol Invictus", reason: "Solo survivability" },
    { class: "Hunter", subclass: "Nightstalker", aspect: "Trapper's Ambush", reason: "Invis revives" },
    { class: "Warlock", subclass: "Voidwalker", aspect: "Feed the Void", reason: "Devour healing" },
  ],
  gm: [
    { class: "Titan", subclass: "Sentinel", aspect: "Bastion", reason: "Overshield generation" },
    { class: "Hunter", subclass: "Nightstalker", aspect: "Vanishing Step", reason: "Safe revives" },
    { class: "Warlock", subclass: "Shadebinder", aspect: "Bleak Watcher", reason: "Crowd control" },
  ],
};

type WeaponSlot = "kinetic" | "energy" | "power";
type GuardianClass = "titan" | "hunter" | "warlock";

interface BuildState {
  name: string;
  activity: string;
  guardianClass: GuardianClass;
  weapons: { kinetic: number; energy: number; power: number };
  exoticArmor: number;
  stats: { mobility: number; resilience: number; recovery: number; discipline: number; intellect: number; strength: number };
}

export default function LoadoutOptimizer() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const [selectedActivity, setSelectedActivity] = useState("pve");
  const [selectedClass, setSelectedClass] = useState<GuardianClass>("titan");
  const [statPriorities, setStatPriorities] = useState({
    mobility: 50,
    resilience: 70,
    recovery: 100,
    discipline: 80,
    intellect: 60,
    strength: 40,
  });
  const [selectedWeapons, setSelectedWeapons] = useState({
    kinetic: 0,
    energy: 0,
    power: 0,
  });
  const [selectedExoticArmor, setSelectedExoticArmor] = useState(0);
  const [copied, setCopied] = useState(false);
  const [showPerks, setShowPerks] = useState<string | null>(null);
  const [buildName, setBuildName] = useState("");
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [compareMode, setCompareMode] = useState(false);
  const [compareBuild, setCompareBuild] = useState<BuildState | null>(null);
  const [loadBuildDialogOpen, setLoadBuildDialogOpen] = useState(false);
  const [dimExportDialogOpen, setDimExportDialogOpen] = useState(false);

  // tRPC queries and mutations
  const savedBuilds = trpc.optimizer.list.useQuery(undefined, { enabled: isAuthenticated });
  const createBuild = trpc.optimizer.create.useMutation({
    onSuccess: () => {
      savedBuilds.refetch();
      toast.success("Build saved!", { description: "Your loadout has been saved to your profile." });
      setSaveDialogOpen(false);
      setBuildName("");
    },
    onError: (error) => {
      toast.error("Failed to save build", { description: error.message });
    },
  });
  const deleteBuild = trpc.optimizer.delete.useMutation({
    onSuccess: () => {
      savedBuilds.refetch();
      toast.success("Build deleted");
    },
  });
  const toggleFavorite = trpc.optimizer.toggleFavorite.useMutation({
    onSuccess: () => {
      savedBuilds.refetch();
    },
  });

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      setLocation("/");
    }
  }, [authLoading, isAuthenticated, setLocation]);

  const handleStatChange = (stat: string, value: number[]) => {
    setStatPriorities(prev => ({ ...prev, [stat]: value[0] }));
  };

  const resetStats = () => {
    setStatPriorities({
      mobility: 50,
      resilience: 50,
      recovery: 50,
      discipline: 50,
      intellect: 50,
      strength: 50,
    });
  };

  const getCurrentBuildState = (): BuildState => ({
    name: buildName || `${ACTIVITIES.find(a => a.id === selectedActivity)?.name} Build`,
    activity: selectedActivity,
    guardianClass: selectedClass,
    weapons: selectedWeapons,
    exoticArmor: selectedExoticArmor,
    stats: statPriorities,
  });

  const loadBuildState = (build: any) => {
    setSelectedActivity(build.activityType);
    setSelectedClass(build.guardianClass);
    setStatPriorities(build.statPriorities as typeof statPriorities);
    
    // Find weapon indices
    const weapons = WEAPON_RECOMMENDATIONS[build.activityType];
    if (weapons && build.kineticWeapon && build.energyWeapon && build.powerWeapon) {
      const kineticIdx = weapons.kinetic.findIndex(w => w.name === build.kineticWeapon.name);
      const energyIdx = weapons.energy.findIndex(w => w.name === build.energyWeapon.name);
      const powerIdx = weapons.power.findIndex(w => w.name === build.powerWeapon.name);
      setSelectedWeapons({
        kinetic: kineticIdx >= 0 ? kineticIdx : 0,
        energy: energyIdx >= 0 ? energyIdx : 0,
        power: powerIdx >= 0 ? powerIdx : 0,
      });
    }
    
    // Find exotic armor index
    if (build.exoticArmor) {
      const exotics = EXOTIC_ARMOR[build.guardianClass]?.[build.activityType] || [];
      const exoticIdx = exotics.findIndex(e => e.name === build.exoticArmor.name);
      setSelectedExoticArmor(exoticIdx >= 0 ? exoticIdx : 0);
    }
  };

  const copyLoadout = () => {
    const activity = ACTIVITIES.find(a => a.id === selectedActivity);
    const weapons = WEAPON_RECOMMENDATIONS[selectedActivity];
    const exotics = EXOTIC_ARMOR[selectedClass]?.[selectedActivity] || [];
    const selectedExotic = exotics[selectedExoticArmor];
    
    const loadoutText = `
🎮 Destiny 2 Loadout - ${activity?.name} (${selectedClass.charAt(0).toUpperCase() + selectedClass.slice(1)})
━━━━━━━━━━━━━━━━━━━━━━━━━━━━

⚔️ WEAPONS
• Kinetic: ${weapons.kinetic[selectedWeapons.kinetic].name} (${weapons.kinetic[selectedWeapons.kinetic].type})
• Energy: ${weapons.energy[selectedWeapons.energy].name} (${weapons.energy[selectedWeapons.energy].type})
• Power: ${weapons.power[selectedWeapons.power].name} (${weapons.power[selectedWeapons.power].type})

🛡️ EXOTIC ARMOR
• ${selectedExotic?.name || "None"} (${selectedExotic?.slot || "N/A"})

📊 STAT PRIORITIES
• Mobility: ${statPriorities.mobility}
• Resilience: ${statPriorities.resilience}
• Recovery: ${statPriorities.recovery}
• Discipline: ${statPriorities.discipline}
• Intellect: ${statPriorities.intellect}
• Strength: ${statPriorities.strength}

🔧 RECOMMENDED MODS
${MOD_RECOMMENDATIONS[selectedActivity].map(m => `• ${m}`).join('\n')}

Generated by Vanguard Ops Loadout Optimizer
    `.trim();

    navigator.clipboard.writeText(loadoutText);
    setCopied(true);
    toast.success("Loadout copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  const saveLoadout = () => {
    const weapons = WEAPON_RECOMMENDATIONS[selectedActivity];
    const exotics = EXOTIC_ARMOR[selectedClass]?.[selectedActivity] || [];
    const selectedExotic = exotics[selectedExoticArmor];
    const subclasses = SUBCLASS_RECOMMENDATIONS[selectedActivity];
    const classSubclass = subclasses.find(s => s.class.toLowerCase() === selectedClass);

    createBuild.mutate({
      name: buildName || `${ACTIVITIES.find(a => a.id === selectedActivity)?.name} Build`,
      activityType: selectedActivity as any,
      guardianClass: selectedClass,
      kineticWeapon: {
        name: weapons.kinetic[selectedWeapons.kinetic].name,
        type: weapons.kinetic[selectedWeapons.kinetic].type,
        tier: weapons.kinetic[selectedWeapons.kinetic].tier,
        perks: Object.values(weapons.kinetic[selectedWeapons.kinetic].perks).flat(),
      },
      energyWeapon: {
        name: weapons.energy[selectedWeapons.energy].name,
        type: weapons.energy[selectedWeapons.energy].type,
        tier: weapons.energy[selectedWeapons.energy].tier,
        perks: Object.values(weapons.energy[selectedWeapons.energy].perks).flat(),
      },
      powerWeapon: {
        name: weapons.power[selectedWeapons.power].name,
        type: weapons.power[selectedWeapons.power].type,
        tier: weapons.power[selectedWeapons.power].tier,
        perks: Object.values(weapons.power[selectedWeapons.power].perks).flat(),
      },
      exoticArmor: selectedExotic ? {
        name: selectedExotic.name,
        slot: selectedExotic.slot,
        description: selectedExotic.description,
      } : undefined,
      statPriorities: statPriorities,
      mods: MOD_RECOMMENDATIONS[selectedActivity],
      subclass: classSubclass ? {
        name: classSubclass.subclass,
        aspect: classSubclass.aspect,
      } : undefined,
    });
  };

  const setAsCompareBuild = () => {
    setCompareBuild(getCurrentBuildState());
    setCompareMode(true);
    toast.success("Build set for comparison", { description: "Now modify the current build to compare" });
  };

  // DIM Export Functions
  const getCurrentLoadoutBuild = (): LoadoutBuild => {
    const activity = ACTIVITIES.find(a => a.id === selectedActivity);
    const weapons = WEAPON_RECOMMENDATIONS[selectedActivity];
    const exotics = EXOTIC_ARMOR[selectedClass]?.[selectedActivity] || [];
    const selectedExotic = exotics[selectedExoticArmor];

    const createWeaponRoll = (weapon: typeof weapons.kinetic[0]): WeaponRoll => ({
      name: weapon.name,
      type: weapon.type,
      rarity: weapon.tier as 'exotic' | 'legendary',
      perks: {
        barrel: weapon.perks.barrel[0],
        magazine: weapon.perks.magazine[0],
        perk1: weapon.perks.perk1[0],
        perk2: weapon.perks.perk2[0],
      },
    });

    return {
      name: buildName || `${activity?.name} Build`,
      activity: activity?.name || selectedActivity,
      guardianClass: selectedClass.charAt(0).toUpperCase() + selectedClass.slice(1),
      weapons: {
        kinetic: createWeaponRoll(weapons.kinetic[selectedWeapons.kinetic]),
        energy: createWeaponRoll(weapons.energy[selectedWeapons.energy]),
        power: createWeaponRoll(weapons.power[selectedWeapons.power]),
      },
      exoticArmor: selectedExotic?.name,
      stats: statPriorities,
      mods: MOD_RECOMMENDATIONS[selectedActivity],
    };
  };

  const handleDIMWishlistDownload = () => {
    const build = getCurrentLoadoutBuild();
    downloadWishlist(build);
    toast.success("Wishlist downloaded!", { description: "Import into DIM via Settings > Wish Lists" });
  };

  const handleDIMLoadoutDownload = () => {
    const build = getCurrentLoadoutBuild();
    downloadLoadoutJSON(build);
    toast.success("Loadout JSON downloaded!", { description: "Import into DIM via Loadouts menu" });
  };

  const handleDIMWishlistCopy = async () => {
    const build = getCurrentLoadoutBuild();
    const success = await copyWishlistToClipboard(build);
    if (success) {
      toast.success("Wishlist copied to clipboard!");
    } else {
      toast.error("Failed to copy to clipboard");
    }
  };

  const handleDIMShareLink = () => {
    const build = getCurrentLoadoutBuild();
    const url = generateDIMShareURL(build);
    navigator.clipboard.writeText(url);
    toast.success("DIM share link copied!", { description: "Share this link with other Guardians" });
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <TricornLogo className="w-16 h-16 mx-auto mb-4 animate-pulse text-primary" />
          <p className="text-muted-foreground">Loading Loadout Optimizer...</p>
        </div>
      </div>
    );
  }

  const currentWeapons = WEAPON_RECOMMENDATIONS[selectedActivity];
  const currentMods = MOD_RECOMMENDATIONS[selectedActivity];
  const currentSubclasses = SUBCLASS_RECOMMENDATIONS[selectedActivity];
  const currentExotics = EXOTIC_ARMOR[selectedClass]?.[selectedActivity] || [];

  return (
    <div className="min-h-screen bg-[#0a1520]">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-[#0a1520]/95 backdrop-blur-md border-b border-cyan-900/30">
        <div className="container flex items-center justify-between h-14 px-4">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setLocation("/dashboard")}
              className="text-cyan-400 hover:text-cyan-300"
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              Back
            </Button>
            <div className="hidden sm:block h-6 w-px bg-cyan-900/50" />
            <div className="hidden sm:flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-cyan-400" />
              <span className="text-sm font-medium text-cyan-100">LOADOUT OPTIMIZER</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {compareMode && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => { setCompareMode(false); setCompareBuild(null); }}
                className="border-red-700 text-red-400 hover:bg-red-900/30"
              >
                <X className="w-4 h-4 mr-1" />
                Exit Compare
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={setAsCompareBuild}
              className="border-purple-700 text-purple-400 hover:bg-purple-900/30"
            >
              <GitCompare className="w-4 h-4 mr-1" />
              Compare
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={copyLoadout}
              className="border-cyan-700 text-cyan-400 hover:bg-cyan-900/30"
            >
              {copied ? <Check className="w-4 h-4 mr-1" /> : <Copy className="w-4 h-4 mr-1" />}
              {copied ? "Copied" : "Copy"}
            </Button>
            <Dialog open={dimExportDialogOpen} onOpenChange={setDimExportDialogOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-amber-700 text-amber-400 hover:bg-amber-900/30"
                >
                  <Download className="w-4 h-4 mr-1" />
                  DIM
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-[#0d1a25] border-cyan-900/50">
                <DialogHeader>
                  <DialogTitle className="text-cyan-100 flex items-center gap-2">
                    <Download className="w-5 h-5 text-amber-400" />
                    Export to DIM
                  </DialogTitle>
                  <DialogDescription className="text-gray-400">
                    Export your loadout to Destiny Item Manager for easy in-game application.
                  </DialogDescription>
                </DialogHeader>
                <div className="py-4 space-y-4">
                  {/* Wishlist Export */}
                  <div className="p-4 rounded-lg bg-[#0a1520] border border-cyan-900/30">
                    <h4 className="text-sm font-medium text-cyan-100 mb-2 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-amber-400" />
                      Wishlist Format
                    </h4>
                    <p className="text-xs text-gray-400 mb-3">
                      Export weapon rolls as a DIM wishlist file. Import via Settings → Wish Lists in DIM.
                    </p>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleDIMWishlistDownload}
                        className="border-cyan-700 text-cyan-400 flex-1"
                      >
                        <Download className="w-4 h-4 mr-1" />
                        Download .txt
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleDIMWishlistCopy}
                        className="border-cyan-700 text-cyan-400"
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Loadout JSON Export */}
                  <div className="p-4 rounded-lg bg-[#0a1520] border border-cyan-900/30">
                    <h4 className="text-sm font-medium text-cyan-100 mb-2 flex items-center gap-2">
                      <ExternalLink className="w-4 h-4 text-purple-400" />
                      Loadout JSON
                    </h4>
                    <p className="text-xs text-gray-400 mb-3">
                      Export as a full DIM loadout with stat constraints. Import via Loadouts menu in DIM.
                    </p>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleDIMLoadoutDownload}
                        className="border-purple-700 text-purple-400 flex-1"
                      >
                        <Download className="w-4 h-4 mr-1" />
                        Download .json
                      </Button>
                    </div>
                  </div>

                  {/* Share Link */}
                  <div className="p-4 rounded-lg bg-[#0a1520] border border-cyan-900/30">
                    <h4 className="text-sm font-medium text-cyan-100 mb-2 flex items-center gap-2">
                      <ExternalLink className="w-4 h-4 text-green-400" />
                      Share Link
                    </h4>
                    <p className="text-xs text-gray-400 mb-3">
                      Generate a shareable link that opens this loadout directly in DIM.
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleDIMShareLink}
                      className="border-green-700 text-green-400 w-full"
                    >
                      <Copy className="w-4 h-4 mr-1" />
                      Copy Share Link
                    </Button>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setDimExportDialogOpen(false)} className="border-cyan-900/50">
                    Close
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <Dialog open={saveDialogOpen} onOpenChange={setSaveDialogOpen}>
              <DialogTrigger asChild>
                <Button
                  size="sm"
                  className="bg-cyan-600 hover:bg-cyan-500 text-white"
                >
                  <Save className="w-4 h-4 mr-1" />
                  Save
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-[#0d1a25] border-cyan-900/50">
                <DialogHeader>
                  <DialogTitle className="text-cyan-100">Save Build</DialogTitle>
                  <DialogDescription className="text-gray-400">
                    Give your loadout a name to save it to your profile.
                  </DialogDescription>
                </DialogHeader>
                <div className="py-4">
                  <Input
                    placeholder="Build name (e.g., 'GM Boss Melter')"
                    value={buildName}
                    onChange={(e) => setBuildName(e.target.value)}
                    className="bg-[#0a1520] border-cyan-900/50 text-cyan-100"
                  />
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setSaveDialogOpen(false)} className="border-cyan-900/50">
                    Cancel
                  </Button>
                  <Button onClick={saveLoadout} disabled={createBuild.isPending} className="bg-cyan-600 hover:bg-cyan-500">
                    {createBuild.isPending ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Save className="w-4 h-4 mr-1" />}
                    Save Build
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      {/* Breadcrumbs */}
      <div className="container px-4 py-3">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Command Center", href: "/dashboard" },
            { label: "Loadout Optimizer" },
          ]}
        />
      </div>

      {/* Main Content */}
      <main className="container px-4 pb-8">
        {/* Saved Builds Bar */}
        {savedBuilds.data && savedBuilds.data.length > 0 && (
          <section className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-medium text-cyan-400 uppercase tracking-wider flex items-center gap-2">
                <Star className="w-4 h-4" />
                Saved Builds ({savedBuilds.data.length}/20)
              </h2>
              <Dialog open={loadBuildDialogOpen} onOpenChange={setLoadBuildDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" className="border-cyan-700 text-cyan-400">
                    <Plus className="w-4 h-4 mr-1" />
                    Load Build
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-[#0d1a25] border-cyan-900/50 max-w-2xl max-h-[80vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle className="text-cyan-100">Your Saved Builds</DialogTitle>
                    <DialogDescription className="text-gray-400">
                      Select a build to load or manage your saved loadouts.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-3 py-4">
                    {savedBuilds.data.map((build) => (
                      <div
                        key={build.id}
                        className="p-4 rounded-lg border border-cyan-900/30 bg-[#0a1520] hover:border-cyan-700/50 transition-all"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-cyan-100">{build.name}</span>
                              {build.isFavorite && <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />}
                              <Badge variant="outline" className="text-xs">
                                {build.activityType.toUpperCase()}
                              </Badge>
                              <Badge variant="outline" className="text-xs capitalize">
                                {build.guardianClass}
                              </Badge>
                            </div>
                            <p className="text-xs text-gray-500 mt-1">
                              Used {build.timesUsed} times • Last used {build.lastUsedAt ? new Date(build.lastUsedAt).toLocaleDateString() : "Never"}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => toggleFavorite.mutate({ id: build.id })}
                              className="text-gray-400 hover:text-yellow-500"
                            >
                              <Star className={`w-4 h-4 ${build.isFavorite ? "fill-yellow-500 text-yellow-500" : ""}`} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                loadBuildState(build);
                                setLoadBuildDialogOpen(false);
                                toast.success(`Loaded "${build.name}"`);
                              }}
                              className="text-cyan-400 hover:text-cyan-300"
                            >
                              Load
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => deleteBuild.mutate({ id: build.id })}
                              className="text-red-400 hover:text-red-300"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </DialogContent>
              </Dialog>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-2">
              {savedBuilds.data.filter(b => b.isFavorite).slice(0, 5).map((build) => (
                <button
                  key={build.id}
                  onClick={() => {
                    loadBuildState(build);
                    toast.success(`Loaded "${build.name}"`);
                  }}
                  className="flex-shrink-0 px-3 py-2 rounded-lg border border-cyan-900/30 bg-[#0d1a25] hover:border-cyan-500/50 transition-all flex items-center gap-2"
                >
                  <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                  <span className="text-sm text-cyan-100">{build.name}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Activity & Class Selector */}
        <section className="mb-6">
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Activity Selector */}
            <div>
              <h2 className="text-sm font-medium text-cyan-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                <Target className="w-4 h-4" />
                Select Activity
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {ACTIVITIES.map((activity) => {
                  const Icon = activity.icon;
                  const isSelected = selectedActivity === activity.id;
                  return (
                    <button
                      key={activity.id}
                      onClick={() => setSelectedActivity(activity.id)}
                      className={`p-4 rounded-lg border transition-all ${
                        isSelected
                          ? "border-cyan-500 bg-cyan-900/30 shadow-lg shadow-cyan-500/20"
                          : "border-cyan-900/30 bg-[#0d1a25] hover:border-cyan-700/50"
                      }`}
                    >
                      <Icon
                        className="w-6 h-6 mx-auto mb-2"
                        style={{ color: isSelected ? activity.color : "#6B7280" }}
                      />
                      <p className={`text-sm font-medium ${isSelected ? "text-cyan-100" : "text-gray-400"}`}>
                        {activity.name}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Class Selector */}
            <div>
              <h2 className="text-sm font-medium text-cyan-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                <Shield className="w-4 h-4" />
                Select Class
              </h2>
              <div className="grid grid-cols-3 gap-3">
                {(["titan", "hunter", "warlock"] as const).map((cls) => {
                  const isSelected = selectedClass === cls;
                  const colors = {
                    titan: "#f97316",
                    hunter: "#06b6d4",
                    warlock: "#a855f7",
                  };
                  return (
                    <button
                      key={cls}
                      onClick={() => setSelectedClass(cls)}
                      className={`p-4 rounded-lg border transition-all ${
                        isSelected
                          ? "border-cyan-500 bg-cyan-900/30 shadow-lg shadow-cyan-500/20"
                          : "border-cyan-900/30 bg-[#0d1a25] hover:border-cyan-700/50"
                      }`}
                    >
                      <div
                        className="w-8 h-8 mx-auto mb-2 rounded-full"
                        style={{ backgroundColor: isSelected ? colors[cls] : "#374151" }}
                      />
                      <p className={`text-sm font-medium capitalize ${isSelected ? "text-cyan-100" : "text-gray-400"}`}>
                        {cls}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Compare Mode Banner */}
        {compareMode && compareBuild && (
          <div className="mb-6 p-4 rounded-lg border border-purple-500/50 bg-purple-900/20">
            <div className="flex items-center gap-3">
              <GitCompare className="w-5 h-5 text-purple-400" />
              <div>
                <p className="text-sm font-medium text-purple-100">Comparing with: {compareBuild.name}</p>
                <p className="text-xs text-purple-300">
                  {ACTIVITIES.find(a => a.id === compareBuild.activity)?.name} • {compareBuild.guardianClass}
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Weapon Recommendations */}
          <div className="lg:col-span-2 space-y-4">
            <Card className="bg-[#0d1a25] border-cyan-900/30">
              <CardHeader className="pb-3">
                <CardTitle className="text-cyan-100 flex items-center gap-2">
                  <Swords className="w-5 h-5 text-cyan-400" />
                  Weapon Recommendations
                </CardTitle>
                <CardDescription className="text-gray-400">
                  Optimized weapon loadout for {ACTIVITIES.find(a => a.id === selectedActivity)?.name}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="kinetic" className="w-full">
                  <TabsList className="grid w-full grid-cols-3 bg-[#0a1520]">
                    <TabsTrigger value="kinetic" className="data-[state=active]:bg-cyan-900/50">Kinetic</TabsTrigger>
                    <TabsTrigger value="energy" className="data-[state=active]:bg-cyan-900/50">Energy</TabsTrigger>
                    <TabsTrigger value="power" className="data-[state=active]:bg-cyan-900/50">Power</TabsTrigger>
                  </TabsList>
                  {(["kinetic", "energy", "power"] as const).map((slot) => (
                    <TabsContent key={slot} value={slot} className="mt-4 space-y-3">
                      {currentWeapons[slot].map((weapon, idx) => (
                        <div key={weapon.name}>
                          <button
                            onClick={() => setSelectedWeapons(prev => ({ ...prev, [slot]: idx }))}
                            className={`w-full p-4 rounded-lg border text-left transition-all ${
                              selectedWeapons[slot] === idx
                                ? "border-cyan-500 bg-cyan-900/20"
                                : "border-cyan-900/30 bg-[#0a1520] hover:border-cyan-700/50"
                            }`}
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="font-medium text-cyan-100">{weapon.name}</span>
                                  <Badge
                                    variant="outline"
                                    className={weapon.tier === "exotic" ? "border-yellow-500 text-yellow-500" : "border-purple-500 text-purple-500"}
                                  >
                                    {weapon.tier}
                                  </Badge>
                                </div>
                                <p className="text-sm text-gray-400 mt-1">{weapon.type}</p>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setShowPerks(showPerks === `${slot}-${idx}` ? null : `${slot}-${idx}`);
                                  }}
                                  className="text-cyan-400 hover:text-cyan-300"
                                >
                                  {showPerks === `${slot}-${idx}` ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                </button>
                                {selectedWeapons[slot] === idx && (
                                  <Check className="w-5 h-5 text-cyan-400" />
                                )}
                              </div>
                            </div>
                            <p className="text-xs text-cyan-400/70 mt-2 flex items-center gap-1">
                              <Info className="w-3 h-3" />
                              {weapon.reason}
                            </p>
                          </button>
                          {/* Perk Recommendations */}
                          {showPerks === `${slot}-${idx}` && (
                            <div className="mt-2 p-3 rounded-lg bg-[#0a1520] border border-cyan-900/20 ml-4">
                              <p className="text-xs font-medium text-cyan-400 mb-2">Recommended Perks</p>
                              <div className="grid grid-cols-2 gap-2 text-xs">
                                <div>
                                  <span className="text-gray-500">Barrel:</span>
                                  <span className="text-cyan-100 ml-1">{weapon.perks.barrel.join(" / ")}</span>
                                </div>
                                <div>
                                  <span className="text-gray-500">Magazine:</span>
                                  <span className="text-cyan-100 ml-1">{weapon.perks.magazine.join(" / ")}</span>
                                </div>
                                <div>
                                  <span className="text-gray-500">Perk 1:</span>
                                  <span className="text-cyan-100 ml-1">{weapon.perks.perk1.join(" / ")}</span>
                                </div>
                                <div>
                                  <span className="text-gray-500">Perk 2:</span>
                                  <span className="text-cyan-100 ml-1">{weapon.perks.perk2.join(" / ")}</span>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </TabsContent>
                  ))}
                </Tabs>
              </CardContent>
            </Card>

            {/* Exotic Armor Recommendations */}
            <Card className="bg-[#0d1a25] border-cyan-900/30">
              <CardHeader className="pb-3">
                <CardTitle className="text-cyan-100 flex items-center gap-2">
                  <Crown className="w-5 h-5 text-yellow-400" />
                  Exotic Armor ({selectedClass.charAt(0).toUpperCase() + selectedClass.slice(1)})
                </CardTitle>
                <CardDescription className="text-gray-400">
                  Best exotic armor for {ACTIVITIES.find(a => a.id === selectedActivity)?.name}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid sm:grid-cols-2 gap-3">
                  {currentExotics.map((exotic, idx) => (
                    <button
                      key={exotic.name}
                      onClick={() => setSelectedExoticArmor(idx)}
                      className={`p-4 rounded-lg border text-left transition-all ${
                        selectedExoticArmor === idx
                          ? "border-yellow-500/50 bg-yellow-900/20"
                          : "border-cyan-900/30 bg-[#0a1520] hover:border-cyan-700/50"
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-cyan-100">{exotic.name}</span>
                            <Badge variant="outline" className="border-yellow-500 text-yellow-500 text-xs">
                              {exotic.slot}
                            </Badge>
                          </div>
                          <p className="text-xs text-gray-400 mt-1">{exotic.description}</p>
                          <p className="text-xs text-cyan-400/70 mt-2">
                            <span className="text-gray-500">Synergy:</span> {exotic.synergy}
                          </p>
                        </div>
                        {selectedExoticArmor === idx && (
                          <Check className="w-5 h-5 text-yellow-400 flex-shrink-0" />
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Subclass Recommendations */}
            <Card className="bg-[#0d1a25] border-cyan-900/30">
              <CardHeader className="pb-3">
                <CardTitle className="text-cyan-100 flex items-center gap-2">
                  <Flame className="w-5 h-5 text-orange-400" />
                  Subclass Recommendations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid sm:grid-cols-3 gap-3">
                  {currentSubclasses.map((sub) => {
                    const isCurrentClass = sub.class.toLowerCase() === selectedClass;
                    return (
                      <div
                        key={sub.class}
                        className={`p-4 rounded-lg border ${
                          isCurrentClass
                            ? "border-cyan-500/50 bg-cyan-900/20"
                            : "border-cyan-900/30 bg-[#0a1520]"
                        }`}
                      >
                        <p className={`text-sm font-medium ${isCurrentClass ? "text-cyan-100" : "text-gray-400"}`}>
                          {sub.class}
                        </p>
                        <p className="text-xs text-purple-400 mt-1">{sub.subclass}</p>
                        <p className="text-xs text-gray-500 mt-2">{sub.aspect}</p>
                        <p className="text-xs text-cyan-400/70 mt-1">{sub.reason}</p>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Stat Priorities & Mods */}
          <div className="space-y-4">
            {/* Stat Priorities with Compare */}
            <Card className="bg-[#0d1a25] border-cyan-900/30">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-cyan-100 flex items-center gap-2">
                    <Shield className="w-5 h-5 text-cyan-400" />
                    Stat Priorities
                  </CardTitle>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={resetStats}
                    className="text-gray-400 hover:text-cyan-400"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {ARMOR_STATS.map((stat) => {
                  const Icon = stat.icon;
                  const currentValue = statPriorities[stat.id as keyof typeof statPriorities];
                  const compareValue = compareBuild?.stats[stat.id as keyof typeof statPriorities];
                  const diff = compareValue ? currentValue - compareValue : 0;
                  
                  return (
                    <div key={stat.id} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Icon className="w-4 h-4" style={{ color: stat.color }} />
                          <span className="text-sm text-cyan-100">{stat.name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-mono text-cyan-400">
                            {currentValue}
                          </span>
                          {compareMode && compareBuild && diff !== 0 && (
                            <span className={`text-xs font-mono ${diff > 0 ? "text-green-400" : "text-red-400"}`}>
                              ({diff > 0 ? "+" : ""}{diff})
                            </span>
                          )}
                        </div>
                      </div>
                      <Slider
                        value={[currentValue]}
                        onValueChange={(value) => handleStatChange(stat.id, value)}
                        max={100}
                        step={10}
                        className="[&_[role=slider]]:bg-cyan-500"
                      />
                    </div>
                  );
                })}
                
                {/* Stat Total */}
                <div className="pt-4 border-t border-cyan-900/30">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-400">Total Priority</span>
                    <span className="text-sm font-mono text-cyan-400">
                      {Object.values(statPriorities).reduce((a, b) => a + b, 0)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Mod Recommendations */}
            <Card className="bg-[#0d1a25] border-cyan-900/30">
              <CardHeader className="pb-3">
                <CardTitle className="text-cyan-100 flex items-center gap-2">
                  <Zap className="w-5 h-5 text-yellow-400" />
                  Recommended Mods
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {currentMods.map((mod, idx) => (
                    <div
                      key={mod}
                      className="flex items-center gap-3 p-2 rounded bg-[#0a1520] border border-cyan-900/20"
                    >
                      <span className="w-6 h-6 rounded bg-cyan-900/50 flex items-center justify-center text-xs text-cyan-400">
                        {idx + 1}
                      </span>
                      <span className="text-sm text-cyan-100">{mod}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
