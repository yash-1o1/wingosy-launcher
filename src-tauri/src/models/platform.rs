use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Platform {
    pub id: String,
    pub name: String,
    pub short_name: Option<String>,
    pub extensions: Vec<String>,
    pub logo_path: Option<String>,
    pub sort_order: i32,
}
impl Platform {
    pub fn new(id: impl Into<String>, name: impl Into<String>, extensions: Vec<&str>) -> Self {
        let id = id.into();
        Self {
            sort_order: platform_sort_order(&id),
            id,
            name: name.into(),
            short_name: None,
            extensions: extensions.into_iter().map(String::from).collect(),
            logo_path: None,
        }
    }
}

pub fn platform_sort_order(id: &str) -> i32 {
    match id {
        "nes" => 100,
        "snes" => 110,
        "n64" => 120,
        "gc" => 130,
        "wii" => 140,
        "wiiu" => 150,
        "switch" => 160,
        "gb" => 200,
        "gbc" => 210,
        "gba" => 220,
        "nds" => 230,
        "3ds" => 240,
        "psx" => 300,
        "ps2" => 310,
        "ps3" => 320,
        "psp" => 350,
        "psvita" => 360,
        "genesis" => 400,
        "gg" => 405,
        "saturn" => 410,
        "dreamcast" => 420,
        "xbox" => 500,
        "xbox360" => 510,
        "vic20" => 600,
        "c64" => 610,
        "dos" => 700,
        "scummvm" => 800,
        "arcade" => 900,
        "pc" => 1_000,
        _ => 10_000,
    }
}

pub fn default_platforms() -> Vec<Platform> {
    vec![
        Platform::new("nes", "Nintendo Entertainment System", vec![".nes", ".unf", ".unif"]),
        Platform::new("snes", "Super Nintendo", vec![".sfc", ".smc"]),
        Platform::new("n64", "Nintendo 64", vec![".n64", ".z64", ".v64"]),
        Platform::new("gc", "Nintendo GameCube", vec![".iso", ".gcm", ".gcz", ".rvz"]),
        Platform::new("wii", "Nintendo Wii", vec![".iso", ".wbfs", ".rvz"]),
        Platform::new("wiiu", "Nintendo Wii U", vec![".wud", ".wux", ".rpx"]),
        Platform::new("switch", "Nintendo Switch", vec![".nsp", ".xci", ".nsz"]),
        Platform::new("gb", "Game Boy", vec![".gb"]),
        Platform::new("gbc", "Game Boy Color", vec![".gbc"]),
        Platform::new("gba", "Game Boy Advance", vec![".gba"]),
        Platform::new("nds", "Nintendo DS", vec![".nds"]),
        Platform::new(
            "3ds",
            "Nintendo 3DS",
            vec![".3ds", ".cia", ".cci", ".cxi", ".zcci"],
        ),
        Platform::new("psx", "PlayStation", vec![".bin", ".cue", ".iso", ".chd", ".pbp"]),
        Platform::new("ps2", "PlayStation 2", vec![".iso", ".bin", ".chd"]),
        Platform::new("ps3", "PlayStation 3", vec![".iso", ".pkg"]),
        Platform::new("psp", "PlayStation Portable", vec![".iso", ".cso", ".chd", ".pbp"]),
        Platform::new("psvita", "PlayStation Vita", vec![".vpk"]),
        Platform::new("genesis", "Sega Genesis", vec![".md", ".gen", ".bin", ".smd"]),
        Platform::new("gg", "Sega Game Gear", vec![".gg"]),
        Platform::new("saturn", "Sega Saturn", vec![".iso", ".bin", ".cue", ".chd"]),
        Platform::new("dreamcast", "Sega Dreamcast", vec![".gdi", ".cdi", ".chd"]),
        Platform::new("xbox", "Xbox", vec![".iso", ".xiso"]),
        Platform::new("xbox360", "Xbox 360", vec![".iso", ".xex"]),
        Platform::new(
            "vic20",
            "Commodore VIC-20",
            vec![".20", ".40", ".60", ".a0", ".b0", ".rom"],
        ),
        Platform::new(
            "c64",
            "Commodore 64",
            vec![
                ".d64", ".d81", ".g64", ".x64", ".nib", ".t64", ".tap", ".prg", ".p00",
                ".crt",
            ],
        ),
        Platform::new("dos", "DOS", vec![".dosz", ".jrc", ".tc"]),
        Platform::new("scummvm", "ScummVM", vec![".scummvm"]),
        Platform::new("arcade", "Arcade", vec![".zip"]),
        Platform::new("pc", "PC Games", vec![".exe"]),
    ]
}

pub fn detect_platform_by_extension(ext: &str) -> Option<String> {
    let ext_lower = ext.to_lowercase();
    for platform in default_platforms() {
        if platform.extensions.iter().any(|e| e == &ext_lower) {
            return Some(platform.id);
        }
    }
    None
}

pub fn map_romm_slug(slug: &str) -> String {
    let normalized = slug.trim().to_ascii_lowercase().replace('_', "-");

    match normalized.as_str() {
        "snes"
        | "super-nintendo"
        | "super-nintendo-entertainment-system"
        | "super-famicom"
        | "superfamicom"
        | "sfc"
        | "sfam" => "snes".into(),
        "nes" | "nintendo-entertainment-system" | "famicom" | "family-computer" | "fc" | "fam" => {
            "nes".into()
        }
        "n64" | "nintendo-64" | "nintendo64" => "n64".into(),
        "gc" | "gamecube" | "nintendo-gamecube" | "ngc" => "gc".into(),
        "wii" | "nintendo-wii" => "wii".into(),
        "wiiu" | "wii-u" | "nintendo-wii-u" | "nintendo-wiiu" => "wiiu".into(),
        "switch" | "nintendo-switch" | "nswitch" => "switch".into(),
        "gb" | "game-boy" | "gameboy" | "nintendo-game-boy" => "gb".into(),
        "gbc" | "game-boy-color" | "gameboy-color" | "gameboycolor" | "nintendo-game-boy-color" => "gbc".into(),
        "gba" | "game-boy-advance" | "gameboy-advance" | "gameboyadvance" | "nintendo-game-boy-advance" => "gba".into(),
        "nds" | "nintendo-ds" | "nintendods" => "nds".into(),
        "3ds" | "nintendo-3ds" | "nintendo3ds" | "new-nintendo-3ds" | "n3ds" => "3ds".into(),
        "psx" | "ps" | "ps1" | "playstation" | "playstation-1" | "playstation1" | "sony-playstation" => "psx".into(),
        "ps2" | "playstation-2" | "playstation2" | "sony-playstation-2" => "ps2".into(),
        "ps3" | "playstation-3" | "playstation3" | "sony-playstation-3" => "ps3".into(),
        "psp" | "playstation-portable" | "sony-psp" => "psp".into(),
        "vita" | "psvita" | "playstation-vita" | "playstationvita" | "ps-vita" | "sony-playstation-vita" => "psvita".into(),
        "genesis" | "sega-genesis" | "mega-drive" | "sega-mega-drive" | "megadrive" | "sega-mega-drive-genesis" => "genesis".into(),
        "gg" | "game-gear" | "gamegear" | "sega-game-gear" | "sgg" => "gg".into(),
        "saturn" | "sega-saturn" => "saturn".into(),
        "dreamcast" | "sega-dreamcast" | "dc" => "dreamcast".into(),
        "xbox" | "microsoft-xbox" => "xbox".into(),
        "xbox360" | "xbox-360" | "microsoft-xbox-360" | "x360" => "xbox360".into(),
        "vic20" | "vic-20" | "commodore-vic20" | "commodore-vic-20" => "vic20".into(),
        "c64" | "commodore-64" | "commodore64" => "c64".into(),
        "arcade" | "mame" | "fbneo" | "final-burn-neo" => "arcade".into(),
        "dos" | "ms-dos" | "msdos" | "ibm-pc-dos" => "dos".into(),
        "scummvm" | "scumm-vm" | "scummvm-games" => "scummvm".into(),
        "pc" | "windows" | "microsoft-windows" => "pc".into(),
        _ => slug.to_string(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn slug_maps_common_romm_slugs() {
        assert_eq!(map_romm_slug("sega-genesis"), "genesis");
        assert_eq!(map_romm_slug("sega-mega-drive-genesis"), "genesis");
        assert_eq!(map_romm_slug("super-nintendo"), "snes");
        assert_eq!(map_romm_slug("nintendo-64"), "n64");
        assert_eq!(map_romm_slug("sony-playstation"), "psx");
        assert_eq!(map_romm_slug("playstation-2"), "ps2");
        assert_eq!(map_romm_slug("nintendo-game-boy-advance"), "gba");
        assert_eq!(map_romm_slug("sega-dreamcast"), "dreamcast");
        assert_eq!(map_romm_slug("nintendo-switch"), "switch");
        assert_eq!(map_romm_slug("vita"), "psvita");
        assert_eq!(map_romm_slug("GAMEBOY_ADVANCE"), "gba");
        assert_eq!(map_romm_slug("nintendo64"), "n64");
        assert_eq!(map_romm_slug("playstation3"), "ps3");
        assert_eq!(map_romm_slug("final_burn_neo"), "arcade");
        assert_eq!(map_romm_slug("commodore-64"), "c64");
        assert_eq!(map_romm_slug("commodore-vic-20"), "vic20");
        assert_eq!(map_romm_slug("ms-dos"), "dos");
        assert_eq!(map_romm_slug("scumm-vm"), "scummvm");
    }

    #[test]
    fn slug_maps_famicom_regional_aliases() {
        assert_eq!(map_romm_slug("fc"), "nes");
        assert_eq!(map_romm_slug("fam"), "nes");
        assert_eq!(map_romm_slug("family_computer"), "nes");
        assert_eq!(map_romm_slug("sfc"), "snes");
        assert_eq!(map_romm_slug("SFAM"), "snes");
    }

    #[test]
    fn slug_maps_game_gear_and_new_3ds_aliases() {
        assert_eq!(map_romm_slug("gamegear"), "gg");
        assert_eq!(map_romm_slug("sega_game_gear"), "gg");
        assert_eq!(map_romm_slug("sgg"), "gg");
        assert_eq!(map_romm_slug("n3ds"), "3ds");
        assert_eq!(map_romm_slug("new_nintendo_3ds"), "3ds");
    }

    #[test]
    fn slug_passes_through_short_ids() {
        assert_eq!(map_romm_slug("snes"), "snes");
        assert_eq!(map_romm_slug("nes"), "nes");
        assert_eq!(map_romm_slug("gba"), "gba");
        assert_eq!(map_romm_slug("psx"), "psx");
    }

    #[test]
    fn slug_unknown_passes_through() {
        assert_eq!(map_romm_slug("neo-geo-pocket"), "neo-geo-pocket");
        assert_eq!(map_romm_slug("Custom_System"), "Custom_System");
    }

    #[test]
    fn default_platforms_follow_stable_family_order() {
        let platforms = default_platforms();
        assert!(platforms
            .windows(2)
            .all(|pair| pair[0].sort_order < pair[1].sort_order));
        assert!(platform_sort_order("unknown-system") > platforms.last().unwrap().sort_order);
    }

    #[test]
    fn extension_detects_common() {
        assert_eq!(detect_platform_by_extension(".sfc"), Some("snes".into()));
        assert_eq!(detect_platform_by_extension(".nes"), Some("nes".into()));
        assert_eq!(detect_platform_by_extension(".gba"), Some("gba".into()));
        assert_eq!(detect_platform_by_extension(".nds"), Some("nds".into()));
        assert_eq!(detect_platform_by_extension(".gg"), Some("gg".into()));
    }

    #[test]
    fn extension_case_insensitive() {
        assert_eq!(detect_platform_by_extension(".SFC"), Some("snes".into()));
        assert_eq!(detect_platform_by_extension(".GBA"), Some("gba".into()));
    }

    #[test]
    fn psp_accepts_chd_images() {
        let psp = default_platforms()
            .into_iter()
            .find(|platform| platform.id == "psp")
            .unwrap();

        assert!(psp.extensions.contains(&".chd".to_string()));
    }

    #[test]
    fn c64_accepts_disk_tape_and_cartridge_images() {
        let c64 = default_platforms()
            .into_iter()
            .find(|platform| platform.id == "c64")
            .unwrap();

        for extension in [".d64", ".t64", ".tap", ".prg", ".crt"] {
            assert!(c64.extensions.contains(&extension.to_string()));
        }
        assert!(!c64.extensions.contains(&".zip".to_string()));
    }

    #[test]
    fn vic20_auto_detection_uses_only_unambiguous_extensions() {
        let vic20 = default_platforms()
            .into_iter()
            .find(|platform| platform.id == "vic20")
            .unwrap();

        for extension in [".20", ".40", ".60", ".a0", ".b0", ".rom"] {
            assert!(vic20.extensions.contains(&extension.to_string()));
            assert_eq!(
                detect_platform_by_extension(extension),
                Some("vic20".into())
            );
        }
        assert_eq!(detect_platform_by_extension(".prg"), Some("c64".into()));
    }

    #[test]
    fn dos_uses_unambiguous_extensions_for_local_detection() {
        let dos = default_platforms()
            .into_iter()
            .find(|platform| platform.id == "dos")
            .unwrap();

        for extension in [".dosz", ".jrc", ".tc"] {
            assert!(dos.extensions.contains(&extension.to_string()));
            assert_eq!(detect_platform_by_extension(extension), Some("dos".into()));
        }
        for extension in [".exe", ".zip", ".iso", ".cue", ".img"] {
            assert!(!dos.extensions.contains(&extension.to_string()));
        }
    }

    #[test]
    fn extension_unknown_returns_none() {
        assert_eq!(detect_platform_by_extension(".xyz"), None);
    }
}
