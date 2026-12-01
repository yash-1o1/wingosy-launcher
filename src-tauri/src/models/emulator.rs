use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::path::{Path, PathBuf};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Emulator {
    pub id: String,
    pub name: String,
    pub executable_path: Option<PathBuf>,
    pub supported_platforms: Vec<String>,
    pub launch_args: Vec<String>,
    pub rom_arg: String,
    pub core_name: Option<String>,
    pub is_retroarch: bool,
    pub is_installed: bool,
    pub github_repo: Option<String>,
    pub asset_pattern: Option<String>,
    pub download_url: Option<String>,
    pub archive_format: Option<String>,
}

pub const THREE_DS_EXECUTABLES: &[&str] = &["azahar.exe", "lime3ds.exe", "citra-qt.exe"];
pub const VITA3K_EXECUTABLES: &[&str] = &["Vita3K.exe", "vita3k.exe"];
pub const SCUMMVM_EXECUTABLES: &[&str] = &["scummvm.exe"];

fn scummvm_target(rom_path: &Path) -> Option<String> {
    if !rom_path
        .extension()
        .is_some_and(|extension| extension.eq_ignore_ascii_case("scummvm"))
    {
        return None;
    }

    let content = std::fs::read_to_string(rom_path).ok()?;
    let target = content.lines().map(str::trim).find(|line| !line.is_empty())?;
    if target.starts_with('-')
        || target
            .chars()
            .any(|character| character.is_whitespace() || character.is_control() || matches!(character, '/' | '\\'))
    {
        return None;
    }

    Some(target.to_string())
}

fn vita_title_id_from_name(name: &str) -> Option<String> {
    let upper = name.to_ascii_uppercase();
    let bytes = upper.as_bytes();

    let is_title_id = |candidate: &[u8]| {
        candidate.len() == 9
            && candidate[..4].iter().all(u8::is_ascii_alphabetic)
            && candidate[4..].iter().all(u8::is_ascii_digit)
    };

    if bytes.len() >= 9 && is_title_id(&bytes[..9]) {
        return Some(upper[..9].to_string());
    }

    for start in 0..bytes.len().saturating_sub(10) {
        if bytes[start] == b'['
            && bytes[start + 10] == b']'
            && is_title_id(&bytes[start + 1..start + 10])
        {
            return Some(upper[start + 1..start + 10].to_string());
        }
    }

    None
}

fn vita_title_id(rom_path: &Path) -> Option<String> {
    let name = rom_path.file_stem()?.to_string_lossy();
    if let Some(title_id) = vita_title_id_from_name(&name) {
        return Some(title_id);
    }

    if !rom_path
        .extension()
        .is_some_and(|extension| extension.eq_ignore_ascii_case("zip"))
    {
        return None;
    }

    let file = std::fs::File::open(rom_path).ok()?;
    let mut archive = zip::ZipArchive::new(file).ok()?;
    for index in 0..archive.len() {
        let entry = archive.by_index(index).ok()?;
        for component in Path::new(entry.name()).components() {
            if let Some(title_id) =
                vita_title_id_from_name(&component.as_os_str().to_string_lossy())
            {
                return Some(title_id);
            }
        }
    }

    None
}

impl Emulator {
    pub fn build_launch_command(&self, rom_path: &str) -> Option<(PathBuf, Vec<String>)> {
        let exe = self.executable_path.as_ref()?;

        let mut args: Vec<String> = self.launch_args.clone();

        if self.id == "vita3k" {
            if let Some(title_id) = vita_title_id(Path::new(rom_path)) {
                args.push("-r".to_string());
                args.push(title_id);
            }
            return Some((exe.clone(), args));
        }

        if self.id == "scummvm" {
            let rom_path = Path::new(rom_path);
            let target = scummvm_target(rom_path)?;
            let game_dir = rom_path.parent()?;
            args.push("-p".to_string());
            args.push(game_dir.to_string_lossy().into_owned());
            args.push(target);
            return Some((exe.clone(), args));
        }

        if self.is_retroarch {
            if let Some(core) = &self.core_name {
                let path = crate::emulators::cores::get_cores_dir(exe).join(core);
                args.push("-L".to_string());
                args.push(if path.is_file() {
                    path.to_string_lossy().into_owned()
                } else {
                    core.clone()
                });
            }
        }

        let rom_arg = self.rom_arg.replace("{rom}", rom_path);
        if !rom_arg.is_empty() {
            args.push(rom_arg);
        } else {
            args.push(rom_path.to_string());
        }

        Some((exe.clone(), args))
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EmulatorConfig {
    pub platform_id: Option<String>,
    pub game_id: Option<i64>,
    pub emulator_id: String,
    pub core_name: Option<String>,
    pub is_default: bool,
}

pub fn default_emulators() -> Vec<Emulator> {
    vec![
        Emulator {
            id: "retroarch".into(),
            name: "RetroArch".into(),
            executable_path: None,
            supported_platforms: vec!["*".into()],
            launch_args: vec![],
            rom_arg: "{rom}".into(),
            core_name: None,
            is_retroarch: true,
            is_installed: false,
            github_repo: None,
            asset_pattern: None,
            download_url: Some("https://buildbot.libretro.com/stable/1.22.1/windows/x86_64/RetroArch.7z".into()),
            archive_format: Some("7z".into()),
        },
        Emulator {
            id: "dolphin".into(),
            name: "Dolphin".into(),
            executable_path: None,
            supported_platforms: vec!["gc".into(), "wii".into()],
            launch_args: vec!["-e".into()],
            rom_arg: "{rom}".into(),
            core_name: None,
            is_retroarch: false,
            is_installed: false,
            github_repo: None,
            asset_pattern: None,
            // Special URL marker - will be resolved via Dolphin's update API
            download_url: Some("dolphin-api://latest".into()),
            archive_format: Some("7z".into()),
        },
        Emulator {
            id: "pcsx2".into(),
            name: "PCSX2".into(),
            executable_path: None,
            supported_platforms: vec!["ps2".into()],
            launch_args: vec![],
            rom_arg: "{rom}".into(),
            core_name: None,
            is_retroarch: false,
            is_installed: false,
            github_repo: Some("PCSX2/pcsx2".into()),
            // Exclude symbols files with negative lookahead pattern
            asset_pattern: Some("(?i)pcsx2.*windows.*x64.*Qt\\.7z$".into()),
            download_url: None,
            archive_format: Some("7z".into()),
        },
        Emulator {
            id: "rpcs3".into(),
            name: "RPCS3".into(),
            executable_path: None,
            supported_platforms: vec!["ps3".into()],
            launch_args: vec!["--no-gui".into()],
            rom_arg: "{rom}".into(),
            core_name: None,
            is_retroarch: false,
            is_installed: false,
            // Official Windows CI builds (`rpcs3.net/latest` triggers 403 for non-browser clients)
            github_repo: Some("RPCS3/rpcs3-binaries-win".into()),
            asset_pattern: Some("(?i)^rpcs3-.*_win64_msvc\\.7z$".into()),
            download_url: None,
            archive_format: Some("7z".into()),
        },
        Emulator {
            id: "ppsspp".into(),
            name: "PPSSPP".into(),
            executable_path: None,
            supported_platforms: vec!["psp".into()],
            launch_args: vec![],
            rom_arg: "{rom}".into(),
            core_name: None,
            is_retroarch: false,
            is_installed: false,
            github_repo: Some("hrydgard/ppsspp".into()),
            asset_pattern: Some("(?i)PPSSPP.*Windows.*x64.*\\.zip$".into()),
            download_url: None,
            archive_format: Some("zip".into()),
        },
        Emulator {
            id: "duckstation".into(),
            name: "DuckStation".into(),
            executable_path: None,
            supported_platforms: vec!["psx".into()],
            launch_args: vec![],
            rom_arg: "{rom}".into(),
            core_name: None,
            is_retroarch: false,
            is_installed: false,
            github_repo: Some("stenzek/duckstation".into()),
            asset_pattern: Some("(?i)duckstation.*windows.*x64.*\\.zip$".into()),
            download_url: None,
            archive_format: Some("zip".into()),
        },
        Emulator {
            id: "cemu".into(),
            name: "Cemu".into(),
            executable_path: None,
            supported_platforms: vec!["wiiu".into()],
            launch_args: vec!["-g".into()],
            rom_arg: "{rom}".into(),
            core_name: None,
            is_retroarch: false,
            is_installed: false,
            github_repo: Some("cemu-project/Cemu".into()),
            asset_pattern: Some("(?i)cemu.*windows.*x64.*\\.zip$".into()),
            download_url: None,
            archive_format: Some("zip".into()),
        },
        Emulator {
            id: "eden".into(),
            name: "Eden".into(),
            executable_path: None,
            supported_platforms: vec!["switch".into()],
            launch_args: vec!["-g".into()],
            rom_arg: "{rom}".into(),
            core_name: None,
            is_retroarch: false,
            is_installed: false,
            // Releases live on git.eden-emu.dev (no GitHub `releases/latest` for upstream)
            github_repo: None,
            asset_pattern: Some("(?i)^Eden-Windows-.*amd64-msvc-standard\\.zip$".into()),
            download_url: Some("forgejo://git.eden-emu.dev/eden-emu/eden".into()),
            archive_format: Some("zip".into()),
        },
        Emulator {
            id: "citra".into(),
            name: "Azahar".into(),
            executable_path: None,
            supported_platforms: vec!["3ds".into()],
            launch_args: vec![],
            rom_arg: "{rom}".into(),
            core_name: None,
            is_retroarch: false,
            is_installed: false,
            github_repo: Some("azahar-emu/azahar".into()),
            asset_pattern: Some("(?i)^azahar-windows-mxe-.*\\.zip$".into()),
            download_url: None,
            archive_format: Some("zip".into()),
        },
        Emulator {
            id: "melonds".into(),
            name: "melonDS".into(),
            executable_path: None,
            supported_platforms: vec!["nds".into()],
            launch_args: vec![],
            rom_arg: "{rom}".into(),
            core_name: None,
            is_retroarch: false,
            is_installed: false,
            github_repo: Some("melonDS-emu/melonDS".into()),
            asset_pattern: Some("(?i)melonDS.*windows.*x86_64.*\\.zip$".into()),
            download_url: None,
            archive_format: Some("zip".into()),
        },
        Emulator {
            id: "mgba".into(),
            name: "mGBA".into(),
            executable_path: None,
            supported_platforms: vec!["gb".into(), "gbc".into(), "gba".into()],
            launch_args: vec![],
            rom_arg: "{rom}".into(),
            core_name: None,
            is_retroarch: false,
            is_installed: false,
            github_repo: Some("mgba-emu/mgba".into()),
            asset_pattern: Some("(?i)mGBA.*win64.*\\.7z$".into()),
            download_url: None,
            archive_format: Some("7z".into()),
        },
        Emulator {
            id: "flycast".into(),
            name: "Flycast".into(),
            executable_path: None,
            supported_platforms: vec!["dreamcast".into()],
            launch_args: vec![],
            rom_arg: "{rom}".into(),
            core_name: None,
            is_retroarch: false,
            is_installed: false,
            github_repo: Some("flyinghead/flycast".into()),
            asset_pattern: Some("(?i)flycast.*win64.*\\.zip$".into()),
            download_url: None,
            archive_format: Some("zip".into()),
        },
        Emulator {
            id: "xemu".into(),
            name: "xemu".into(),
            executable_path: None,
            supported_platforms: vec!["xbox".into()],
            launch_args: vec!["-dvd_path".into()],
            rom_arg: "{rom}".into(),
            core_name: None,
            is_retroarch: false,
            is_installed: false,
            github_repo: Some("xemu-project/xemu".into()),
            asset_pattern: Some("(?i)xemu.*win.*\\.zip$".into()),
            download_url: None,
            archive_format: Some("zip".into()),
        },
        Emulator {
            id: "xenia".into(),
            name: "Xenia Canary".into(),
            executable_path: None,
            supported_platforms: vec!["xbox360".into()],
            launch_args: vec![],
            rom_arg: "{rom}".into(),
            core_name: None,
            is_retroarch: false,
            is_installed: false,
            github_repo: Some("xenia-canary/xenia-canary".into()),
            asset_pattern: Some("(?i)xenia_canary.*\\.zip$".into()),
            download_url: None,
            archive_format: Some("zip".into()),
        },
        Emulator {
            id: "mame".into(),
            name: "MAME".into(),
            executable_path: None,
            supported_platforms: vec!["arcade".into()],
            launch_args: vec![],
            rom_arg: "{rom}".into(),
            core_name: None,
            is_retroarch: false,
            is_installed: false,
            github_repo: Some("mamedev/mame".into()),
            // Releases use e.g. mame0287b_x64.exe (not "*64bit*"); prefer 64-bit MSVC build over arm64
            asset_pattern: Some("(?i)^mame\\d+b_x64\\.exe$".into()),
            download_url: None,
            archive_format: Some("exe".into()),
        },
        Emulator {
            id: "vita3k".into(),
            name: "Vita3K".into(),
            executable_path: None,
            supported_platforms: vec!["psvita".into()],
            launch_args: vec![],
            rom_arg: "".into(),
            core_name: None,
            is_retroarch: false,
            is_installed: false,
            github_repo: Some("Vita3K/Vita3K-builds".into()),
            asset_pattern: Some("(?i)^vita3k-.*-windows-x86_64\\.7z$".into()),
            download_url: None,
            archive_format: Some("7z".into()),
        },
        Emulator {
            id: "scummvm".into(),
            name: "ScummVM".into(),
            executable_path: None,
            supported_platforms: vec!["scummvm".into()],
            launch_args: vec![],
            rom_arg: "".into(),
            core_name: None,
            is_retroarch: false,
            is_installed: false,
            github_repo: None,
            asset_pattern: None,
            download_url: Some(
                "https://downloads.scummvm.org/frs/scummvm/2026.4.0/scummvm-2026.4.0-win32-x86_64.zip".into(),
            ),
            archive_format: Some("zip".into()),
        },
    ]
}

pub fn retroarch_cores() -> HashMap<String, &'static str> {
    let mut cores = HashMap::new();
    cores.insert("nes".into(), "fceumm_libretro.dll");
    cores.insert("snes".into(), "snes9x_libretro.dll");
    cores.insert("n64".into(), "mupen64plus_next_libretro.dll");
    cores.insert("gb".into(), "gambatte_libretro.dll");
    cores.insert("gbc".into(), "gambatte_libretro.dll");
    cores.insert("gba".into(), "mgba_libretro.dll");
    cores.insert("nds".into(), "melonds_libretro.dll");
    cores.insert("genesis".into(), "genesis_plus_gx_libretro.dll");
    cores.insert("gg".into(), "genesis_plus_gx_libretro.dll");
    cores.insert("psx".into(), "pcsx_rearmed_libretro.dll");
    cores.insert("dreamcast".into(), "flycast_libretro.dll");
    cores.insert("psp".into(), "ppsspp_libretro.dll");
    cores.insert("vic20".into(), "vice_xvic_libretro.dll");
    cores.insert("c64".into(), "vice_x64_libretro.dll");
    cores.insert("dos".into(), "dosbox_pure_libretro.dll");
    cores.insert("arcade".into(), "mame_libretro.dll");
    cores
}

/// Compatible libretro DLLs in preference order for each platform.
///
/// The first entry remains Wingosy's default. Additional entries are only
/// selected when they are already installed or explicitly chosen by the user.
pub fn retroarch_core_candidates() -> HashMap<String, Vec<&'static str>> {
    let mut cores: HashMap<String, Vec<&'static str>> = retroarch_cores()
        .into_iter()
        .map(|(platform, core)| (platform, vec![core]))
        .collect();
    cores.insert(
        "n64".into(),
        vec![
            "mupen64plus_next_libretro.dll",
            "parallel_n64_libretro.dll",
        ],
    );
    cores
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;

    #[test]
    fn game_gear_uses_genesis_plus_gx_by_default() {
        assert_eq!(
            retroarch_cores().get("gg").copied(),
            Some("genesis_plus_gx_libretro.dll")
        );
    }

    #[test]
    fn commodore_64_uses_vice_x64_by_default() {
        assert_eq!(
            retroarch_cores().get("c64").copied(),
            Some("vice_x64_libretro.dll")
        );
    }

    #[test]
    fn vic20_uses_vice_xvic_by_default() {
        assert_eq!(
            retroarch_cores().get("vic20").copied(),
            Some("vice_xvic_libretro.dll")
        );
    }

    #[test]
    fn dos_uses_dosbox_pure_by_default() {
        assert_eq!(
            retroarch_cores().get("dos").copied(),
            Some("dosbox_pure_libretro.dll")
        );
    }

    #[test]
    fn n64_offers_parallel_without_changing_the_default() {
        assert_eq!(
            retroarch_core_candidates().get("n64"),
            Some(&vec![
                "mupen64plus_next_libretro.dll",
                "parallel_n64_libretro.dll",
            ])
        );
        assert_eq!(
            retroarch_cores().get("n64").copied(),
            Some("mupen64plus_next_libretro.dll")
        );
    }

    #[test]
    fn retroarch_launch_uses_the_same_configured_core_as_discovery() {
        let temp = tempfile::tempdir().unwrap();
        let exe = temp.path().join("retroarch.exe");
        let cores = temp.path().join("Custom Cores");
        let core_name = "mgba_libretro.dll";
        let core_path = cores.join(core_name);
        std::fs::write(&exe, "").unwrap();
        std::fs::create_dir(&cores).unwrap();
        std::fs::write(&core_path, "").unwrap();
        std::fs::write(
            temp.path().join("retroarch.cfg"),
            "libretro_directory = \":/Custom Cores\"\n",
        )
        .unwrap();

        let installed = crate::emulators::detection::find_retroarch_cores(&exe);
        assert_eq!(installed.len(), 1);
        assert_eq!(installed[0].path, core_path);

        let mut emulator = default_emulators()
            .into_iter()
            .find(|emulator| emulator.is_retroarch)
            .expect("RetroArch emulator definition");
        emulator.executable_path = Some(exe);
        emulator.core_name = Some(core_name.to_owned());
        let (_, args) = emulator.build_launch_command("demo.gba").unwrap();
        let core_arg = args.iter().position(|arg| arg == "-L").unwrap();
        assert_eq!(Path::new(&args[core_arg + 1]), core_path.as_path());
        assert_eq!(emulator.core_name.as_deref(), Some(core_name));
    }

    #[test]
    fn azahar_metadata_and_launch_command_are_supported() {
        let mut emulator = default_emulators()
            .into_iter()
            .find(|emulator| emulator.id == "citra")
            .expect("3DS emulator definition");

        assert_eq!(emulator.name, "Azahar");
        assert_eq!(emulator.github_repo.as_deref(), Some("azahar-emu/azahar"));
        assert!(THREE_DS_EXECUTABLES.contains(&"azahar.exe"));

        let pattern = regex_lite::Regex::new(
            emulator.asset_pattern.as_deref().expect("Azahar asset pattern"),
        )
        .expect("valid Azahar asset pattern");
        assert!(pattern.is_match("azahar-windows-mxe-2126.1.2.zip"));
        assert!(!pattern.is_match("azahar-windows-mxe-2126.1.2-installer.exe"));

        emulator.executable_path = Some(PathBuf::from("C:/Emulators/Azahar/azahar.exe"));
        for path in ["C:/Roms/Game.3ds", "C:/Roms/Game.zcci"] {
            let (executable, args) = emulator
                .build_launch_command(path)
                .expect("Azahar launch command");
            assert_eq!(executable, PathBuf::from("C:/Emulators/Azahar/azahar.exe"));
            assert_eq!(args, vec![path]);
        }
    }

    #[test]
    fn vita3k_metadata_and_title_id_launch_are_supported() {
        let mut emulator = default_emulators()
            .into_iter()
            .find(|emulator| emulator.id == "vita3k")
            .expect("Vita3K emulator definition");

        assert_eq!(
            emulator.github_repo.as_deref(),
            Some("Vita3K/Vita3K-builds")
        );
        assert!(VITA3K_EXECUTABLES.contains(&"Vita3K.exe"));

        let pattern = regex_lite::Regex::new(
            emulator
                .asset_pattern
                .as_deref()
                .expect("Vita3K asset pattern"),
        )
        .expect("valid Vita3K asset pattern");
        assert!(pattern.is_match("vita3k-4100-610e6970-windows-x86_64.7z"));
        assert!(!pattern.is_match("vita3k-4100-610e6970-windows-arm64.7z"));

        emulator.executable_path = Some(PathBuf::from("C:/Emulators/Vita3K/Vita3K.exe"));
        let (executable, args) = emulator
            .build_launch_command("C:/Roms/[PCSE00546] Persona 4 Golden.vpk")
            .expect("Vita3K launch command");
        assert_eq!(executable, PathBuf::from("C:/Emulators/Vita3K/Vita3K.exe"));
        assert_eq!(args, vec!["-r", "PCSE00546"]);
    }

    #[test]
    fn vita3k_opens_without_a_game_when_title_id_is_unknown() {
        let mut emulator = default_emulators()
            .into_iter()
            .find(|emulator| emulator.id == "vita3k")
            .expect("Vita3K emulator definition");
        emulator.executable_path = Some(PathBuf::from("C:/Emulators/Vita3K/Vita3K.exe"));

        let (_, args) = emulator
            .build_launch_command("C:/Roms/Persona 4 Golden.vpk")
            .expect("Vita3K launch command");
        assert!(args.is_empty());
    }

    #[test]
    fn vita3k_reads_title_id_from_a_zip_entry() {
        let temp = tempfile::tempdir().expect("temporary Vita archive directory");
        let archive_path = temp.path().join("Persona 4 Golden.zip");
        let archive_file = std::fs::File::create(&archive_path).expect("Vita archive file");
        let mut archive = zip::ZipWriter::new(archive_file);
        archive
            .start_file(
                "PCSE00120/sce_sys/param.sfo",
                zip::write::SimpleFileOptions::default(),
            )
            .expect("Vita archive entry");
        archive.write_all(b"metadata").expect("Vita archive data");
        archive.finish().expect("finished Vita archive");

        assert_eq!(vita_title_id(&archive_path).as_deref(), Some("PCSE00120"));
    }

    #[test]
    fn scummvm_launch_reads_full_target_from_pointer_file() {
        let temp = tempfile::tempdir().unwrap();
        let pointer = temp.path().join("monkey.scummvm");
        std::fs::write(&pointer, "scumm:monkey\n").unwrap();
        let mut emulator = default_emulators()
            .into_iter()
            .find(|emulator| emulator.id == "scummvm")
            .unwrap();
        emulator.executable_path = Some(PathBuf::from("C:/ScummVM/scummvm.exe"));

        let (_, args) = emulator
            .build_launch_command(&pointer.to_string_lossy())
            .unwrap();

        assert_eq!(
            args,
            vec![
                "-p".to_string(),
                temp.path().to_string_lossy().into_owned(),
                "scumm:monkey".to_string(),
            ]
        );
    }

    #[test]
    fn scummvm_launch_rejects_option_like_pointer_content() {
        let temp = tempfile::tempdir().unwrap();
        let pointer = temp.path().join("unsafe.scummvm");
        std::fs::write(&pointer, "--config=unexpected.ini\n").unwrap();
        let mut emulator = default_emulators()
            .into_iter()
            .find(|emulator| emulator.id == "scummvm")
            .unwrap();
        emulator.executable_path = Some(PathBuf::from("C:/ScummVM/scummvm.exe"));

        assert!(emulator
            .build_launch_command(&pointer.to_string_lossy())
            .is_none());
    }
}
