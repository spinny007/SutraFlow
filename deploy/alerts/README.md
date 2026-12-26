# Example receivers for alerts

SutraFlow sends alerts by email itself, and to chat tools by webhook: for those you need no script. These examples show what happens on the other side of a webhook, as a start for your own automation.

| File | For | Needs |
| --- | --- | --- |
| `alert-receiver.ps1` | Windows PowerShell 5.1, PowerShell 7 | nothing else |
| `alert-receiver.sh` | Linux | bash, socat, openssl; curl for email |

Both do the same: they listen on this computer only, check the signature, add one line for each alert to a file and, when a mail server is set, send the alert by email.

```
2026-12-26T09:07:15Z trigger.paused [SutraFlow] Critical: Trigger paused. Orders in / New message (project Shop, production) is paused. ...
```

## Try it

1. In the Admin Console, store a secret for the signature. Then open *Alert channels* and press *New channel*: kind *webhook*, address `http://localhost:9099/`, and this secret as *Signing secret*.
2. Start the script on the same computer, with the same secret value.

   Windows:

   ```powershell
   $env:ALERT_SECRET = 'the same value'
   $env:ALERT_FILE = 'C:\logs\sutraflow-alerts.log'
   powershell -ExecutionPolicy Bypass -File .\alert-receiver.ps1
   ```

   Linux:

   ```sh
   export ALERT_SECRET='the same value' ALERT_FILE=/var/log/sutraflow-alerts.log
   ./alert-receiver.sh
   ```

3. Open the channel again and press *Send a test*. A line appears in the file.
4. Under *Alert rules*, choose the channel in *Trigger paused* and in the other rules you need.

For email, also set `ALERT_SMTP_HOST`, `ALERT_SMTP_USER`, `ALERT_SMTP_PASSWORD`, `ALERT_MAIL_FROM` and `ALERT_MAIL_TO`. All settings are listed at the top of each script.

## In production

- Run the script as a service (systemd, or a scheduled task that starts with Windows), so that it is there after a restart. Give it the secrets through the service, not in the file.
- It answers on this computer only and without TLS. For alerts from other servers, put it behind your reverse proxy with HTTPS, and always set `ALERT_SECRET`.
- The file is not limited in size: add it to your log rotation.
- The shell script passes the signing secret to openssl on its command line, where other users of the same computer could see it for a moment. Use it on a server that you do not share.
- When the script answers with an error, SutraFlow tries three times and shows in the alert that it was not delivered.
- To act on alerts, use the field `type`, and `trigger.cause` for a paused trigger. All fields, and how to resume a trigger from a pipeline, are in the administrator guide under *Alerts for support and DevOps*.
- `SUTRA_OPS_WEBHOOK_URL` can point to the same script. The engine then also reports the loss of its own database there; set `SUTRA_OPS_WEBHOOK_SECRET` to the same value.
