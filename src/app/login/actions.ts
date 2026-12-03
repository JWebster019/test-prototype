"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function readCredentials(formData: FormData) {
  return {
    email: String(formData.get("email") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
  };
}

function backToLogin(params: Record<string, string>): never {
  redirect(`/login?${new URLSearchParams(params).toString()}`);
}

export async function login(formData: FormData) {
  const { email, password } = readCredentials(formData);
  if (!email || !password) backToLogin({ error: "Enter your email and password." });

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) backToLogin({ error: error.message });

  revalidatePath("/", "layout");
  redirect("/");
}

export async function signup(formData: FormData) {
  const { email, password } = readCredentials(formData);
  if (!email || !password) backToLogin({ error: "Enter your email and password." });

  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${origin}/auth/confirm` },
  });
  if (error) backToLogin({ error: error.message });

  // With email confirmation on (Supabase's default) there is no session yet.
  if (!data.session) {
    backToLogin({ message: "Check your email to confirm your account, then log in." });
  }

  revalidatePath("/", "layout");
  redirect("/");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}
