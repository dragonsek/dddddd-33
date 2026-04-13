"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Shield, Zap, Cpu, ShoppingCart, MessageCircle, Loader2, Target, Eye, Lock, Globe } from "lucide-react";

export default function LandingPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/v1/products")
      .then(res => res.json())
      .then(data => {
        if(data.success) {
          setProducts(data.data);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-[#050508] text-white selection:bg-[#a855f7]/30 selection:text-[#a855f7]">
      {/* Background Effects */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#7c3aed]/10 blur-[120px] rounded-full animate-pulse" />
        <div className="absolute bottom-[10%] right-[-10%] w-[30%] h-[50%] bg-[#a855f7]/10 blur-[120px] rounded-full animate-pulse" style={{ animationDelay: '2s' }} />
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.03] mix-blend-overlay" />
      </div>

      {/* Navbar */}
      <nav className="fixed top-0 w-full z-50 bg-[#050508]/60 backdrop-blur-xl border-b border-white/5 py-4">
        <div className="container mx-auto px-6 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#7c3aed] to-[#a855f7] flex items-center justify-center text-white font-bold shadow-[0_0_20px_rgba(124,58,237,0.3)] group-hover:shadow-[0_0_30px_rgba(124,58,237,0.5)] transition-all">
              T
            </div>
            <span className="font-bold text-xl tracking-tight">Terminated<span className="text-[#a855f7]">.lol</span></span>
          </Link>
          <div className="flex items-center gap-8">
            <div className="hidden md:flex items-center gap-6">
              <a href="#store" className="text-sm font-medium text-white/70 hover:text-white transition-colors">Store</a>
              <a href="#technology" className="text-sm font-medium text-white/70 hover:text-white transition-colors">Technology</a>
              <a href="https://discord.gg/terminated" target="_blank" className="text-sm font-medium text-white/70 hover:text-white transition-colors">Discord</a>
            </div>
            <Link href="/client" className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all text-sm font-semibold">
              Client Panel
            </Link>
          </div>
        </div>
      </nav>

      <main className="relative z-10">
        {/* Hero Section */}
        <section className="pt-44 pb-24 text-center container mx-auto px-6">
          <div className="inline-flex items-center gap-2 bg-white/5 px-4 py-2 rounded-full border border-white/10 text-xs font-bold uppercase tracking-widest text-[#a855f7] mb-10 animate-fade-in">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10b981] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#10b981]"></span>
            </span>
            Security First: 0 Total Detections In 2026
          </div>

          <h1 className="text-6xl md:text-8xl font-black mb-8 leading-[1.1] animate-slide-up">
            Unleash the <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#7c3aed] via-[#a855f7] to-[#ec4899]">Unfair Advantage.</span>
          </h1>
          
          <p className="max-w-2xl mx-auto text-white/50 text-xl mb-12 animate-slide-up" style={{ animationDelay: "0.1s" }}>
            The most advanced private cheating ecosystem. Terminated.lol provides bespoke internal and external solutions with elite-tier kernel protection.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-slide-up" style={{ animationDelay: "0.2s" }}>
            <a href="#store" className="group flex items-center gap-3 px-8 py-4 rounded-2xl bg-[#7c3aed] hover:bg-[#a855f7] text-white font-bold transition-all shadow-[0_4px_20px_rgba(124,58,237,0.3)] hover:shadow-[0_4px_30px_rgba(168,85,247,0.5)] active:scale-95">
              <ShoppingCart size={20} className="group-hover:scale-110 transition-transform" />
              Browse Cheat Store
            </a>
            <a href="https://discord.gg/terminated" target="_blank" className="flex items-center gap-3 px-8 py-4 rounded-2xl bg-white/5 border border-white/10 hover:border-[#7c3aed] font-bold transition-all hover:bg-white/10">
              <MessageCircle size={20} />
              Join Our Community
            </a>
          </div>
        </section>

        {/* Store Section */}
        <section id="store" className="py-24 container mx-auto px-6 scroll-mt-20">
          <div className="flex flex-col md:flex-row items-end justify-between mb-16 gap-6">
            <div className="text-left">
              <h2 className="text-4xl font-black mb-4">Elite <span className="text-[#a855f7]">Software</span></h2>
              <p className="text-white/50 max-w-md">
                Live status and automated deployment. Every license includes 24/7 priority support and instant delivery.
              </p>
            </div>
            <div className="flex gap-2">
              <div className="px-4 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold uppercase">Undetected</div>
              <div className="px-4 py-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-bold uppercase">Updating</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {loading ? (
              <div className="col-span-full flex flex-col items-center justify-center py-20 bg-white/5 rounded-3xl border border-dashed border-white/10">
                <Loader2 className="animate-spin text-[#a855f7] mb-4" size={48} />
                <p className="text-white/40 font-medium">Synchronizing with Monolith API...</p>
              </div>
            ) : (
              products.map(p => (
                <div key={p.id} className="group relative p-px rounded-3xl overflow-hidden bg-gradient-to-b from-white/10 to-transparent hover:from-[#7c3aed]/50 hover:to-transparent transition-all duration-500">
                  <div className="relative h-full p-8 rounded-[23px] bg-[#0a0a0f] flex flex-col">
                    <div className="flex items-start justify-between mb-6">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-white/10 to-transparent flex items-center justify-center border border-white/5 group-hover:border-[#7c3aed]/50 group-hover:bg-[#7c3aed]/10 transition-all">
                         <Target size={28} className="text-white/40 group-hover:text-[#a855f7] transition-all" />
                      </div>
                      <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter
                        ${p.detection_status === 'undetected' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' : 
                          p.detection_status === 'detected' ? 'bg-red-500/10 text-red-500 border border-red-500/30' : 
                          'bg-amber-500/10 text-amber-400 border border-amber-500/30'}`}>
                        {p.detection_status}
                      </div>
                    </div>
                    
                    <h3 className="text-2xl font-black mb-2 group-hover:text-white transition-colors">{p.name}</h3>
                    <div className="flex items-center gap-2 mb-6">
                      <code className="text-[10px] text-[#a855f7] bg-[#a855f7]/10 px-2 py-0.5 rounded border border-[#a855f7]/20 uppercase font-black">Stable v{p.version}</code>
                      <code className="text-[10px] text-white/30 bg-white/5 px-2 py-0.5 rounded border border-white/10 uppercase font-black">{p.type}</code>
                    </div>

                    <p className="text-white/40 text-sm mb-8 flex-1 line-clamp-3">
                      {p.description || "The definitive choice for competitive play. Featuring advanced visibility, aim assistance, and complete account security."}
                    </p>
                    
                    <Link href="/client" className="w-full flex items-center justify-center gap-2 py-4 rounded-xl bg-white/5 border border-white/10 group-hover:bg-[#7c3aed] group-hover:border-[#7c3aed] text-white font-bold transition-all text-sm group-hover:shadow-[0_4px_20px_rgba(124,58,237,0.4)]">
                      Purchase License <ShoppingCart size={16} />
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Features / Technology Section */}
        <section id="technology" className="py-24 relative">
          <div className="absolute inset-0 bg-white/[0.02] border-y border-white/5" />
          <div className="container mx-auto px-6 relative">
            <div className="text-center mb-20">
              <h2 className="text-4xl font-black mb-4">Elite <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#7c3aed] to-[#ec4899]">Technology Stack</span></h2>
              <p className="text-white/50 max-w-lg mx-auto">We don't just sell software. We engineer the foundation of account security and performance.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {[
                { icon: Shield, title: "Ring0 Kernel", desc: "Drivers operating at the highest privilege level to bypass the most intrusive anti-cheats.", color: "#7c3aed" },
                { icon: Lock, title: "Encrypted Stream", desc: "Your payload is streamed securely piece-by-piece to memory, leaving no trace on disk.", color: "#10b981" },
                { icon: Eye, title: "Visual Clarity", desc: "Industry-leading ESP rendering with zero flicker and zero performance impact.", color: "#3b82f6" },
                { icon: Globe, title: "Any Region", desc: "Our infrastructure span 12 globally located edge servers for minimum latency everywhere.", color: "#f59e0b" }
              ].map((f, i) => (
                <div key={i} className="p-8 rounded-3xl bg-white/5 border border-white/10 hover:bg-white/[0.08] transition-all group">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-6" style={{ background: `${f.color}20`, color: f.color }}>
                    <f.icon size={28} />
                  </div>
                  <h3 className="text-xl font-bold mb-3">{f.title}</h3>
                  <p className="text-white/40 text-sm leading-relaxed">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-32 container mx-auto px-6 text-center">
          <div className="max-w-4xl mx-auto p-12 md:p-20 rounded-[40px] bg-gradient-to-br from-[#7c3aed]/20 via-transparent to-[#a855f7]/20 border border-white/10 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-[#7c3aed]/20 blur-[100px] rounded-full" />
            
            <h2 className="text-4xl md:text-5xl font-black mb-6">Ready to dominate?</h2>
            <p className="text-white/50 text-xl mb-10 max-w-xl mx-auto">
              Join thousands of satisfied users who have chosen Terminated.lol for their gaming needs.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/client" className="px-10 py-5 rounded-2xl bg-white text-black font-black hover:bg-white/90 transition-all active:scale-95 text-lg">
                Get Started Now
              </Link>
              <a href="https://discord.gg/terminated" target="_blank" className="px-10 py-5 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 font-black transition-all text-lg">
                Join Discord
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="py-12 border-t border-white/5 mt-20 relative z-10">
        <div className="container mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-[#7c3aed] to-[#a855f7] flex items-center justify-center text-[10px] font-bold text-white shadow-[0_0_10px_rgba(124,58,237,0.3)]">
              T
            </div>
            <span className="text-sm font-bold text-white/50">Terminated.lol</span>
          </div>
          <div className="text-white/30 text-xs">
            © {new Date().getFullYear()} Terminated.lol Ecosystem. Engineered for Performance.
          </div>
          <div className="flex items-center gap-6">
            <a href="#" className="text-xs text-white/30 hover:text-white transition-colors">Terms of Service</a>
            <a href="#" className="text-xs text-white/30 hover:text-white transition-colors">Privacy Policy</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
