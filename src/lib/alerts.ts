import { getDb, listAlerts, queryAvailability } from "./db";
import { LOYALTY_PROGRAMS } from "./programs";
import { AlertRule, AwardAvailability } from "./types";

export interface AlertEvaluationSummary {
  checkedAlerts: number;
  newMatches: number;
  webhooksSent: number;
  checkedAt: string;
}

async function sendWebhookNotification(
  webhookUrl: string,
  alert: AlertRule,
  award: AwardAvailability
): Promise<string> {
  if (!webhookUrl) return "skipped";
  const programName = LOYALTY_PROGRAMS[award.program]?.shortName ?? award.program;
  const content = `✈️ **OpenAwards Alert: ${alert.name}**\n${award.origin} → ${award.destination} on **${award.departure_date}** (${award.cabin.toUpperCase()})\n**${award.points.toLocaleString()} pts** + $${award.taxes_usd} via ${programName} (${award.seats_available} seat${award.seats_available > 1 ? "s" : ""}, ${award.direct ? "Direct" : `${award.stops} stop`})`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content, // Discord compatible
        text: content, // Slack compatible
        alert: { id: alert.id, name: alert.name },
        award,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);
    return res.ok ? "sent" : `http_${res.status}`;
  } catch {
    return "failed";
  }
}

export async function evaluateAllAlerts(): Promise<AlertEvaluationSummary> {
  const db = getDb();
  const alerts = listAlerts().filter((a) => a.active);
  const now = new Date().toISOString();
  let newMatches = 0;
  let webhooksSent = 0;

  const insertEvent = db.prepare(`
    INSERT OR IGNORE INTO alert_events
    (alert_id, award_id, summary, points, taxes_usd, program, origin, destination, departure_date, cabin, webhook_status, created_at)
    VALUES (@alert_id, @award_id, @summary, @points, @taxes_usd, @program, @origin, @destination, @departure_date, @cabin, @webhook_status, @created_at)
  `);

  const markChecked = db.prepare(
    "UPDATE alerts SET last_checked_at = ? WHERE id = ?"
  );
  const markTriggered = db.prepare(
    "UPDATE alerts SET last_triggered_at = ? WHERE id = ?"
  );

  for (const alert of alerts) {
    const { items } = queryAvailability({
      origin: alert.origin || undefined,
      destination: alert.destination || undefined,
      cabin: alert.cabin || undefined,
      program: alert.program || undefined,
      maxPoints: alert.max_points,
      dateFrom: alert.date_from || undefined,
      dateTo: alert.date_to || undefined,
      directOnly: alert.direct_only,
      minSeats: alert.min_seats,
      sortBy: "points",
      sortDir: "asc",
      limit: 10,
    });

    markChecked.run(now, alert.id);

    let triggeredThisRun = false;
    for (const award of items) {
      const exists = db
        .prepare("SELECT 1 FROM alert_events WHERE alert_id = ? AND award_id = ?")
        .get(alert.id, award.id);
      if (exists) continue;

      const targetWebhook = alert.webhook_url || process.env.ALERT_WEBHOOK_URL || "";
      const webhookStatus = await sendWebhookNotification(targetWebhook, alert, award);
      if (webhookStatus === "sent") webhooksSent += 1;

      const programName = LOYALTY_PROGRAMS[award.program]?.shortName ?? award.program;
      const summary = `${award.origin} → ${award.destination} (${award.departure_date}) · ${award.cabin.toUpperCase()} · ${award.points.toLocaleString()} pts + $${award.taxes_usd} via ${programName}`;

      insertEvent.run({
        alert_id: alert.id,
        award_id: award.id,
        summary,
        points: award.points,
        taxes_usd: award.taxes_usd,
        program: award.program,
        origin: award.origin,
        destination: award.destination,
        departure_date: award.departure_date,
        cabin: award.cabin,
        webhook_status: webhookStatus,
        created_at: now,
      });
      newMatches += 1;
      triggeredThisRun = true;
    }

    if (triggeredThisRun) {
      markTriggered.run(now, alert.id);
    }
  }

  return {
    checkedAlerts: alerts.length,
    newMatches,
    webhooksSent,
    checkedAt: now,
  };
}
