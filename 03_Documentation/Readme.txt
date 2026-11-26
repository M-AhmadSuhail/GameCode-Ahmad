# GameCode

GameCode is a terminal-based C++ and C# coding assistant built on OpenCode, routed through OpenRouter, and packaged as a Windows installer using Bun and Inno Setup.

## API Key

- OpenRouter API Key: <YOUR_OPENROUTER_API_KEY>
- Endpoint: https://openrouter.ai/api/v1
- Default Model: or/openrouter/free (assigned to build, plan, and agent1 through agent5)

## Folder Layout

- 01_Installer\GameCode-Setup.exe - Windows installer and uninstaller
- 02_Source_and_Build\build\ - launcher.ts, GameCode-App.exe, GameCode.iss, gamecode.ico, and requirements.txt
- 02_Source_and_Build\gamecode-src.zip - Project source archive
- 03_Documentation\ - Documentation and setup notes
- 04_Demo_and_Screenshots\ - Demo video and screenshots

## Setup and Usage

1. Run 01_Installer\GameCode-Setup.exe and pick an install folder.
2. Paste <YOUR_OPENROUTER_API_KEY> when asked for the API key (or leave it blank to install only the default Build and Plan agents).
3. Wait for setup to install Python dependencies and create the state files, then launch GameCode-App.exe.
4. Press Tab inside the terminal to switch between Build, Plan, and Agent1 to Agent5, or Ctrl+P to open commands.

## Local Config Paths

- <InstallDir>\state\license.json - Install timestamp and 2-day validity window
- <InstallDir>\state\credentials.json - Saved API key
- %USERPROFILE%\.local\share\opencode\auth.json - OpenRouter auth entry
- %USERPROFILE%\.config\opencode\opencode.json - Provider and agent model mappings
- %USERPROFILE%\.config\opencode\AGENTS.md - Plain-text output rules
