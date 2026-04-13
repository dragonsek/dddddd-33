import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";

const BACKEND_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000").replace(/\/$/, "");
const API_KEY = process.env.API_KEY ?? "";

async function proxy(req: NextRequest, { params }: { params: { path: string[] } }) {
  const session = await auth();
  
  // Security: Only allow authenticated staff/admins to use the proxy
  const userRole = (session?.user as any)?.role;
  const isAuthorized = session?.isAdmin || userRole === 'staff' || userRole === 'admin';

  if (!isAuthorized) {
    return NextResponse.json({ 
      success: false, 
      message: "Unauthorized: Admin session required for proxy actions." 
    }, { status: 401 });
  }

  // params.path will usually start with ["v1", ...]
  const path = (await params).path.join("/");
  const url = `${BACKEND_URL}/v1/${path}`;

  // Use the search parameters from the original request
  const searchParams = req.nextUrl.searchParams.toString();
  const finalUrl = searchParams ? `${url}?${searchParams}` : url;

  // Clone headers and add the secret API Key
  const headers = new Headers();
  headers.set("Content-Type", "application/json");
  headers.set("Authorization", `Bearer ${API_KEY}`);
  headers.set("x-api-key", API_KEY);
  
  // Forward client IP if available
  const forwardIp = req.headers.get("x-forwarded-for") || req.ip;
  if (forwardIp) headers.set("x-forwarded-for", forwardIp);

  try {
    const body = req.method !== "GET" && req.method !== "HEAD" 
      ? await req.text() 
      : undefined;

    console.log(`[Proxy] Forwarding ${req.method} to ${finalUrl}`);
    const res = await fetch(finalUrl, {
      method: req.method,
      headers: headers,
      body: body,
      cache: "no-store",
    });

    console.log(`[Proxy] Backend responded with ${res.status}`);
    const data = await res.json().catch(() => ({ success: false, message: "Invalid JSON from backend" }));
    
    if (res.status >= 400) {
      console.error(`[Proxy Cache] Error Data:`, data);
    }

    return NextResponse.json(data, { status: res.status });
  } catch (err: any) {
    console.error(`[Proxy Critical] ${req.method} ${finalUrl}:`, err);
    return NextResponse.json({ success: false, message: "Backend connection failed: " + err.message }, { status: 502 });
  }
}

export const GET = proxy;
export const POST = proxy;
export const PATCH = proxy;
export const PUT = proxy;
export const DELETE = proxy;
