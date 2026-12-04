/** @type {import('next').NextConfig} */

// Dominio del proyecto de Supabase, para permitir que next/image optimice
// las imágenes guardadas en Supabase Storage.
const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : "*.supabase.co";

// Encabezados de seguridad para todas las páginas.
// (No se define Content-Security-Policy: Next.js usa scripts en línea y una
// política mal ajustada podría dejar la tienda en blanco.)
const encabezadosSeguridad = [
  // El navegador no "adivina" tipos de archivo: evita ejecutar un archivo disfrazado.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Nadie puede meter la tienda en un iframe de otro sitio (clickjacking).
  { key: "X-Frame-Options", value: "DENY" },
  // Al salir hacia otro sitio solo se manda el dominio, no la ruta completa.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Fuerza HTTPS durante 2 años.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  // La tienda no usa cámara, micrófono ni ubicación.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig = {
  reactStrictMode: true,
  // No avisar a los de afuera que el sitio usa Next.js.
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: encabezadosSeguridad }];
  },
  experimental: {
    // El checkout manda el comprobante de transferencia (hasta 10 MB) en una Server Action;
    // el límite por defecto es 1 MB.
    serverActions: { bodySizeLimit: "12mb" },
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: supabaseHost,
        pathname: "/storage/v1/object/public/**",
      },
      // Supabase local (supabase start)
      { protocol: "http", hostname: "127.0.0.1", port: "54321" },
    ],
    // Las fotos de producto se ven chicas: no hace falta generar tamaños enormes.
    deviceSizes: [360, 480, 640, 768, 1024, 1280],
    imageSizes: [64, 96, 128, 192, 256],
  },
};

export default nextConfig;
