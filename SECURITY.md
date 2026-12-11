# Security policy / Политика безопасности

Worldbook is a locally operated Windows application. Manuscripts and project data are stored locally. The proofreading engine is an offline LanguageTool subprocess using private stdin/stdout; it is not a hosted API.

## Reporting a vulnerability

Use the repository's Security tab and its private vulnerability reporting form. If the form is unavailable, contact the repository maintainer privately. Do not post exploit details, credentials, or real project files in a public issue.

Please include the affected version, reproduction steps using synthetic data, expected impact, and any relevant logs with secrets and personal data removed. The latest released build is the supported version for security fixes.

## Verify a release

Download the ZIP and matching SHA-256 file from GitHub Releases. On Windows run:

```powershell
Get-FileHash .\Worldbook-windows-x64.zip -Algorithm SHA256
```

Compare the result to the hash in the accompanying .sha256 file. BUILD-INFO.txt inside the ZIP identifies the exact source commit and Actions run. Source availability and checksums improve transparency, but do not constitute a security guarantee. The executable is not Authenticode-signed.