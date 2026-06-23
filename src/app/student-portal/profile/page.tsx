"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getStudentProfile, updateStudentProfile } from "@/lib/actions/student-profile";
import { Camera, Save } from "lucide-react";

export default function StudentProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [student, setStudent] = useState<any>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    dateOfBirth: "",
    emergencyContact: "",
    emergencyPhone: "",
    medicalFlags: "",
    photo: "",
  });

  useEffect(() => {
    getStudentProfile()
      .then((s) => {
        setStudent(s);
        setForm({
          firstName: s.firstName || "",
          lastName: s.lastName || "",
          email: s.email || "",
          phone: s.phone || "",
          dateOfBirth: s.dateOfBirth
            ? new Date(s.dateOfBirth).toISOString().split("T")[0]
            : "",
          emergencyContact: s.emergencyContact || "",
          emergencyPhone: s.emergencyPhone || "",
          medicalFlags: s.medicalFlags
            ? JSON.parse(s.medicalFlags).join(", ")
            : "",
          photo: s.photo || "",
        });
        if (s.photo) setPhotoPreview(s.photo);
        setLoading(false);
      })
      .catch(() => {
        router.push("/student-portal/login");
      });
  }, [router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string;
      setPhotoPreview(result);
      setForm((prev) => ({ ...prev, photo: result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await updateStudentProfile(form);
      setMessage({ type: "success", text: "Profile updated successfully." });
    } catch (err) {
      setMessage({ type: "error", text: "Failed to update profile." });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#e2e8f0] border-t-[#c53030]" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="rounded-xl border border-[#e2e8f0] bg-white p-8">
        <div className="flex items-center gap-6">
          <label className="group relative cursor-pointer">
            {photoPreview ? (
              <img
                src={photoPreview}
                alt="Profile"
                className="h-20 w-20 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#1a1a2e] text-3xl font-bold text-white">
                {form.firstName[0] || "?"}
                {form.lastName[0] || "?"}
              </div>
            )}
            <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
              <Camera className="h-6 w-6 text-white" />
            </div>
            <input
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              className="hidden"
            />
          </label>
          <div>
            <h1 className="text-2xl font-bold text-[#1a1a2e]">
              {form.firstName} {form.lastName}
            </h1>
            <p className="text-sm text-gray-500">Edit your profile details below.</p>
          </div>
        </div>
      </div>

      {message && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            message.type === "success"
              ? "border-green-200 bg-green-50 text-green-700"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
          <h2 className="mb-4 text-lg font-semibold text-[#1a1a2e]">Personal Information</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-gray-700">First Name</label>
              <input
                type="text"
                name="firstName"
                value={form.firstName}
                onChange={handleChange}
                required
                className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm text-[#1a1a2e] outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Last Name</label>
              <input
                type="text"
                name="lastName"
                value={form.lastName}
                onChange={handleChange}
                required
                className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm text-[#1a1a2e] outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Email</label>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm text-[#1a1a2e] outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Phone</label>
              <input
                type="tel"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm text-[#1a1a2e] outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Date of Birth</label>
              <input
                type="date"
                name="dateOfBirth"
                value={form.dateOfBirth}
                onChange={handleChange}
                className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm text-[#1a1a2e] outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
              />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
          <h2 className="mb-4 text-lg font-semibold text-[#1a1a2e]">Emergency Contact</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-gray-700">Contact Name</label>
              <input
                type="text"
                name="emergencyContact"
                value={form.emergencyContact}
                onChange={handleChange}
                className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm text-[#1a1a2e] outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Contact Phone</label>
              <input
                type="tel"
                name="emergencyPhone"
                value={form.emergencyPhone}
                onChange={handleChange}
                className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm text-[#1a1a2e] outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
              />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#e2e8f0] bg-white p-6">
          <h2 className="mb-4 text-lg font-semibold text-[#1a1a2e]">Medical Information</h2>
          <div>
            <label className="block text-sm font-medium text-gray-700">Medical Flags</label>
            <textarea
              name="medicalFlags"
              value={form.medicalFlags}
              onChange={handleChange}
              rows={3}
              placeholder="e.g. asthma, allergies, diabetes"
              className="mt-1 block w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm text-[#1a1a2e] outline-none focus:border-[#c53030] focus:ring-1 focus:ring-[#c53030]"
            />
            <p className="mt-1 text-xs text-gray-400">Separate multiple flags with commas.</p>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 rounded-lg bg-[#c53030] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#9b2c2c] disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
