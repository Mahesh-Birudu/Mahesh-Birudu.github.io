# Dev Stories intranet assistant — 1.8.3

The Application Customizer hosts an in-page conversation panel. It uses the employee’s SPFx AadTokenProvider token for Power Platform API and the published Copilot Studio App-channel conversation endpoint. No client secret, anonymous channel, or browser transcript persistence is used. Source access still depends on the agent’s configured knowledge, connections, sharing and tenant permissions; verify with authorized and restricted users before production use.

The branded sparkle opens a 360px-wide panel capped at 480px height. Viewport constraints shrink the panel on smaller screens. Close, Send, New chat, work-account and information controls use Fluent UI icons. The message box grows up to 96px; conversation content scrolls separately. Escape closes the panel and restores focus.

## Deployment

1. Build and package extensions/m365-extensions using supported Node 22 and the existing scripts. Preserve solution and component IDs.
2. Upload m365-company-header.sppkg to the existing SharePoint app catalog, deploy, and upgrade the Metrics app.
3. Review delegated Power Platform API / CopilotStudio.Copilots.Invoke in SharePoint admin API access. This applies to the shared SPFx principal, including other trusted components and scripts.
4. Configure and publish an authenticated Copilot Studio agent, use its verified App-channel connection URL in CopilotSdkSession.ts, and grant intended users access. Never use an anonymous channel to bypass authorization.
5. Confirm supported billing capacity before live replies. Test permissions, source citations and denied users separately.

## Verified tenant limitation

Copilot Studio Preview returned EnforcementUsageCredits: the environment is out of credits. Power Platform admin showed zero prepaid credits and zero billing plans. No paid capacity or billing was enabled; the owner chose to keep it free. This package supplies the UI and authenticated connection, but does not supply free model inference or promise live replies. The SharePoint HTTP 401/403 message alone does not establish a precise authorization cause. A fresh-token request and redacted structured service diagnostics are included.

## Supported conversation content

Plain text and HTTPS Markdown source links are supported. Model text is rendered as React text, never injected HTML. Cards and attachments are not implemented. Closing or resetting drops the local conversation; Microsoft service retention remains governed by tenant policies.
