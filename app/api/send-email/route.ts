import { NextRequest, NextResponse } from "next/server"

const SERVICES: Record<string, string> = {
  "corporate-travel": "Corporate travel",
  "medical-evacuation": "Medical evacuation",
  "mice-events": "MICE and events",
  leisure: "Leisure travel",
  other: "Other",
}

function escapeHtml(value: string) {
  return value.replace(/[&<>\"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '\"': "&quot;",
      "'": "&#39;",
    }
    return entities[character]
  })
}

function readText(value: unknown, maxLength: number) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : ""
}

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json()
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 })
    }

    const fields = body as Record<string, unknown>
    if (fields.website) {
      return NextResponse.json({ success: true }, { status: 200 })
    }

    const name = readText(fields.name, 120)
    const email = readText(fields.email, 254)
    const company = readText(fields.company, 200)
    const phone = readText(fields.phone, 40)
    const service = readText(fields.service, 40)
    const dateFrom = readText(fields.date_from, 10)
    const dateTo = readText(fields.date_to, 10)
    const message = readText(fields.message, 5000)

    if (!name || !email || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Invalid required fields" }, { status: 400 })
    }

    const apiKey = process.env.RESEND_API_KEY
    const emailDomain = process.env.RESEND_EMAIL_DOMAIN
    if (!apiKey || !emailDomain) {
      return NextResponse.json({ error: "Email is not configured" }, { status: 503 })
    }

    const serviceLabel = SERVICES[service] ?? "Not specified"
    const rows = [
      ["Name", name],
      ["Company", company],
      ["Email", email],
      ["Phone", phone],
      ["Service", serviceLabel],
      ["Travel dates", [dateFrom, dateTo].filter(Boolean).join(" to ")],
    ]
      .map(([label, value]) => `<tr><td><strong>${label}</strong></td><td>${escapeHtml(value) || "-"}</td></tr>`)
      .join("")

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from: `Insight Travels Website <website@${emailDomain}>`,
        to: "outbound@insighttravels.in",
        reply_to: email,
        subject: `Website enquiry: ${serviceLabel} from ${name.slice(0, 80)}`,
        html: `<h2>New website enquiry</h2><table>${rows}</table><p><strong>Message</strong></p><p>${escapeHtml(message).replace(/\n/g, "<br>")}</p>`,
      }),
    })

    if (!response.ok) {
      return NextResponse.json({ error: "Failed to send email" }, { status: 502 })
    }

    return NextResponse.json({ success: true }, { status: 200 })
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
