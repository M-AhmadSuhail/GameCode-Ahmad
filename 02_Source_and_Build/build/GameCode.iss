[Setup]
AppName=GameCode
AppVersion=1.0.0
AppPublisher=Muhammad Ahmad Suhail
DefaultDirName=D:\GameCode
DefaultGroupName=GameCode
OutputDir=D:\GameCode-Submission\01_Installer
OutputBaseFilename=GameCode-Setup
SetupIconFile=D:\GameCode-Submission\02_Source_and_Build\build\gamecode.ico
UninstallDisplayIcon={app}\GameCode-App.exe
UninstallDisplayName=GameCode Uninstaller
Compression=lzma2
SolidCompression=yes
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
PrivilegesRequired=lowest

[Files]
Source: "D:\GameCode-Submission\02_Source_and_Build\src\packages\cli\dist\cli-windows-x64\bin\*"; DestDir: "{app}\bin"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "D:\GameCode-Submission\02_Source_and_Build\build\requirements.txt"; DestDir: "{app}"; Flags: ignoreversion
Source: "D:\GameCode-Submission\02_Source_and_Build\build\GameCode-App.exe"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{group}\GameCode"; Filename: "{app}\GameCode-App.exe"; WorkingDir: "{app}"; IconFilename: "{app}\GameCode-App.exe"
Name: "{autodesktop}\GameCode"; Filename: "{app}\GameCode-App.exe"; WorkingDir: "{app}"; IconFilename: "{app}\GameCode-App.exe"; Tasks: desktopicon

[Tasks]
Name: "desktopicon"; Description: "Create a &desktop shortcut"; GroupDescription: "Additional icons:"; Flags: unchecked

[Code]
var
  ApiKeyPage: TInputQueryWizardPage;
  ApiKeyValue: string;

procedure InitializeWizard;
begin
  ApiKeyPage := CreateInputQueryPage(
    wpSelectDir,
    'OpenCode Console / Zen API Key',
    'Enter your OpenRouter API key to connect OpenRouter and use GPT-4o mini.',
    'Leave blank to install with default Build and Plan agents only.'
  );
  ApiKeyPage.Add('API Key:', False);
end;

function NextButtonClick(CurPageID: Integer): Boolean;
begin
  Result := True;
  if CurPageID = ApiKeyPage.ID then
  begin
    ApiKeyValue := Trim(ApiKeyPage.Values[0]);
  end;
end;

procedure CurStepChanged(CurStep: TSetupStep);
var
  StateDir, CacheDir, TmpDir, LicenseFile, KeyFile, TimestampStr: string;
  UserProfile, AuthDir, AuthFile, ConfigDir, ConfigFile: string;
begin
  if CurStep = ssPostInstall then
  begin
    StateDir := ExpandConstant('{app}\state');
    CacheDir := ExpandConstant('{app}\cache\pip');
    TmpDir := ExpandConstant('{app}\tmp');
    ForceDirectories(StateDir);
    ForceDirectories(CacheDir);
    ForceDirectories(TmpDir);

    TimestampStr := GetDateTimeString('yyyy-mm-dd"T"hh:nn:ss', '-', ':');
    LicenseFile := StateDir + '\license.json';
    SaveStringToFile(
      LicenseFile,
      '{"installed_at":"' + TimestampStr + '","valid_days":2}',
      False
    );

    KeyFile := StateDir + '\credentials.json';
    SaveStringToFile(
      KeyFile,
      '{"api_key":"' + ApiKeyValue + '"}',
      False
    );

    UserProfile := GetEnv('USERPROFILE');
    if UserProfile <> '' then
    begin
      ConfigDir := UserProfile + '\.config\opencode';
      ForceDirectories(ConfigDir);
      SaveStringToFile(
        ConfigDir + '\AGENTS.md',
        'Formatting Rule:' + #13#10 +
        '- Do NOT use any emojis, pictographs, keycap numbers, or decorative Unicode icons anywhere in your responses, headings, or lists. Use plain ASCII numbers, dashes, and text only.' + #13#10,
        False
      );

      if ApiKeyValue <> '' then
      begin
        AuthDir := UserProfile + '\.local\share\opencode';
        ForceDirectories(AuthDir);
        AuthFile := AuthDir + '\auth.json';
        SaveStringToFile(
          AuthFile,
          '{"openrouter":{"type":"api","key":"' + ApiKeyValue + '"}}',
          False
        );

        ConfigFile := ConfigDir + '\opencode.json';
        SaveStringToFile(
          ConfigFile,
          '{"$schema":"https://opencode.ai/config.json","provider":{"or":{"npm":"@ai-sdk/openai-compatible","options":{"baseURL":"https://openrouter.ai/api/v1","apiKey":"' + ApiKeyValue + '"},"models":{"openai/gpt-4o-mini":{"name":"GPT-4o mini"}}}},"model":"or/openai/gpt-4o-mini","agent":{"build":{"model":"or/openai/gpt-4o-mini"},"plan":{"model":"or/openai/gpt-4o-mini"},"agent1":{"model":"or/openai/gpt-4o-mini"},"agent2":{"model":"or/openai/gpt-4o-mini"},"agent3":{"model":"or/openai/gpt-4o-mini"},"agent4":{"model":"or/openai/gpt-4o-mini"},"agent5":{"model":"or/openai/gpt-4o-mini"}}}',
          False
        );
      end;
    end;
  end;
end;

[Run]
Filename: "cmd.exe"; Parameters: "/c set PIP_CACHE_DIR={app}\cache\pip && set TMP={app}\tmp && set TEMP={app}\tmp && (where python >nul 2>&1 || winget install -e --id Python.Python.3.12 --silent --accept-package-agreements --accept-source-agreements) && set ""PATH=%LOCALAPPDATA%\Programs\Python\Python312;%LOCALAPPDATA%\Programs\Python\Python312\Scripts;%PATH%"" && python -m pip install --cache-dir {app}\cache\pip -r ""{app}\requirements.txt"" > ""{app}\setup.log"" 2>&1"; StatusMsg: "Installing Python runtime and dependencies..."; Flags: waituntilterminated
Filename: "{app}\GameCode-App.exe"; Description: "Launch GameCode"; WorkingDir: "{app}"; Flags: postinstall nowait skipifsilent

[UninstallDelete]
Type: filesandordirs; Name: "{app}"




