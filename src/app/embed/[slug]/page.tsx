import { getWidgetData, submitLeadCapture } from "@/lib/actions/lead-capture";
import { redirect } from "next/navigation";

const FIELD_LABELS: Record<string, string> = {
  firstName: "First Name",
  lastName: "Last Name",
  email: "Email",
  phone: "Phone",
};

const FIELD_TYPES: Record<string, string> = {
  firstName: "text",
  lastName: "text",
  email: "email",
  phone: "tel",
};

export default async function EmbedPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ success?: string }>;
}) {
  const { slug } = await params;
  const { success } = await searchParams;
  const data = await getWidgetData(slug);

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white p-8">
        <p className="text-gray-500">Form not available</p>
      </div>
    );
  }

  const fields: string[] = JSON.parse(data.form.fields);
  const primaryColor = data.branding?.primaryColor || "#1a1a2e";
  const accentColor = data.branding?.accentColor || "#c53030";
  const { form } = data;

  async function handleSubmit(formData: FormData) {
    "use server";

    const allFields: Record<string, string> = {};
    for (const key of formData.keys()) {
      allFields[key] = formData.get(key) as string;
    }

    const result = await submitLeadCapture(slug, allFields);

    if (result.success) {
      if (form.redirectUrl) {
        redirect(form.redirectUrl);
      }
      redirect(`/embed/${slug}?success=1`);
    }
  }

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white p-8">
        <div className="w-full max-w-md text-center">
          <h2
            className="text-2xl font-bold"
            style={{ color: primaryColor }}
          >
            Thank You!
          </h2>
          <p className="mt-2 text-gray-600">
            Your information has been submitted successfully. We&apos;ll be in
            touch soon.
          </p>
          {form.redirectUrl && (
            <a
              href={form.redirectUrl}
              className="mt-6 inline-block rounded-lg px-6 py-2.5 text-sm font-medium text-white transition-colors hover:opacity-90"
              style={{ backgroundColor: accentColor }}
            >
              Continue
            </a>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex min-h-screen items-center justify-center bg-white p-4"
      style={{ "--accent": accentColor, "--primary": primaryColor } as React.CSSProperties}
    >
      <div className="w-full max-w-md">
        <h2 className="text-xl font-bold" style={{ color: primaryColor }}>
          {form.title}
        </h2>
        {form.description && (
          <p className="mt-1 text-sm text-gray-600">{form.description}</p>
        )}

        <form action={handleSubmit} className="mt-6 space-y-4">
          {fields.map((field) => (
            <div key={field}>
              <label
                htmlFor={field}
                className="block text-sm font-medium text-gray-700"
              >
                {FIELD_LABELS[field] || field}
              </label>
              <input
                id={field}
                name={field}
                type={FIELD_TYPES[field] || "text"}
                required={field === "firstName" || field === "lastName"}
                className="mt-1 w-full rounded-lg border border-[#e2e8f0] px-3 py-2.5 text-sm outline-none transition-colors focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]"
              />
            </div>
          ))}

          <button
            type="submit"
            className="w-full rounded-lg px-4 py-2.5 text-sm font-medium text-white transition-colors hover:opacity-90"
            style={{ backgroundColor: accentColor }}
          >
            {form.buttonText}
          </button>

          <p className="text-center text-xs text-gray-400">
            Powered by MAS
          </p>
        </form>
      </div>
    </div>
  );
}
