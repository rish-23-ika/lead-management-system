import { NextRequest, NextResponse } from "next/server";
import { classifyRequirement } from "@/lib/ai";
import { sendLeadEmail } from "@/lib/email";
import { insertLead, updateLead } from "@/lib/supabase";
import type { LeadFormData } from "@/lib/types";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as LeadFormData;

    const { name, email, phone, company, requirement } = body;

    if (!name?.trim() || !email?.trim() || !phone?.trim() || !requirement?.trim()) {
      return NextResponse.json(
        { error: "Name, email, phone, and requirement are required" },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return NextResponse.json({ error: "Invalid email address" }, { status: 400 });
    }

    const lead = await insertLead({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      company: company?.trim() || null,
      requirement: requirement.trim(),
    });

    const classification = await classifyRequirement(requirement.trim());
    if (classification) {
      await updateLead(lead.id, {
        ai_category: classification.category,
        ai_priority: classification.priority,
      });
    }

    try {
      await sendLeadEmail({
        to: lead.email,
        name: lead.name,
        requirement: lead.requirement,
        leadId: lead.id,
      });

      await updateLead(lead.id, { email_sent: true });
    } catch (emailError) {
      console.error("Email send failed:", emailError);
      return NextResponse.json(
        {
          error:
            emailError instanceof Error
              ? emailError.message
              : "Lead saved but email could not be sent",
          leadId: lead.id,
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      message: "Lead submitted successfully! Check your email for a confirmation.",
      leadId: lead.id,
      ai: classification,
    });
  } catch (error) {
    console.error("Submit error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to process submission",
      },
      { status: 500 }
    );
  }
}
