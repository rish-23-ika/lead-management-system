export interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string | null;
  requirement: string;
  created_at: string;
  email_sent: boolean;
  opened: boolean;
  opened_at: string | null;
  clicked: boolean;
  clicked_at: string | null;
  ai_category: string | null;
  ai_priority: string | null;
}

export interface DashboardStats {
  totalLeads: number;
  emailsSent: number;
  emailsOpened: number;
  openRate: number;
  linksClicked: number;
  clickRate: number;
}

export interface LeadFormData {
  name: string;
  email: string;
  phone: string;
  company?: string;
  requirement: string;
}

export interface AiClassification {
  category: string;
  priority: "High" | "Medium" | "Low";
}
