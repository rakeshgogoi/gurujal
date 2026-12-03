/**
 * newsletterUnsubscribe — one document per address that has opted
 * out of GuruJal newsletters. Created by the website when someone
 * clicks "Unsubscribe" in a newsletter email; /admin/newsletter skips
 * every address listed here.
 *
 * Deleting a document here re-subscribes that address, so only do
 * that if the person asks to be added back.
 */
import { defineField, defineType } from "sanity";

export const newsletterUnsubscribeType = defineType({
  name: "newsletterUnsubscribe",
  title: "Newsletter unsubscribe",
  type: "document",
  fields: [
    defineField({ name: "email", title: "Email", type: "string", readOnly: true }),
    defineField({
      name: "source",
      title: "How they unsubscribed",
      type: "string",
      readOnly: true,
      description: "“link” = the link in the email; “one-click” = their mail app's Unsubscribe button.",
    }),
    defineField({ name: "unsubscribedAt", title: "Unsubscribed at", type: "datetime", readOnly: true }),
  ],
  orderings: [
    {
      title: "Most recent",
      name: "unsubscribedAtDesc",
      by: [{ field: "unsubscribedAt", direction: "desc" }],
    },
  ],
  preview: {
    select: { email: "email", unsubscribedAt: "unsubscribedAt" },
    prepare: ({ email, unsubscribedAt }) => ({
      title: email || "Unknown address",
      subtitle: unsubscribedAt
        ? `Unsubscribed ${new Date(unsubscribedAt).toLocaleDateString()}`
        : "Unsubscribed",
    }),
  },
});
