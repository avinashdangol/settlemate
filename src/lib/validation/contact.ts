import { z } from "zod";

export const contactSchema = z.object({
  name: z.string().trim().max(120).optional().or(z.literal("")),
  email: z.string().trim().toLowerCase().max(254).email({ message: "invalidEmail" }),
  category: z.enum(["contact", "feedback_general", "bug", "content"]).default("contact"),
  message: z.string().trim().min(10, { message: "messageTooShort" }).max(5000, { message: "messageTooLong" }),
  // Honeypot: real users never fill this hidden field.
  website: z.string().max(0).optional().or(z.literal("")),
});

export type ContactInput = z.infer<typeof contactSchema>;
