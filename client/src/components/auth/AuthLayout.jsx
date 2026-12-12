import Navbar from "../Navbar";

export default function AuthLayout({
  eyebrow,
  title,
  description,
  benefits = [],
  imageSrc = "/images/auth-login.jpg",
  imageAlt = "EduConnect learning session",
  children,
}) {
  return (
    <div className="flex min-h-screen flex-col bg-white font-sans text-slate-900">
      <Navbar />

      <div className="grid flex-1 lg:grid-cols-12">
        {/* Left Visual Panel (Preserves original split layout with real image + blue overlay) */}
        <aside className="relative isolate hidden overflow-hidden bg-blue-700 text-white lg:col-span-5 lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-14">
          <img
            src={imageSrc}
            alt={imageAlt}
            className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
          />

          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-linear-to-t from-blue-950/92 via-blue-800/78 to-blue-600/60"
          />

          <div>
            <span className="inline-block rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold tracking-wider text-blue-100 uppercase ring-1 ring-white/25 backdrop-blur-xs">
              {eyebrow}
            </span>

            <h1 className="mt-5 text-3xl leading-tight font-extrabold tracking-tight text-white xl:text-4xl">
              {title}
            </h1>

            <p className="mt-4 text-base leading-7 text-blue-100">
              {description}
            </p>
          </div>

          {benefits.length > 0 && (
            <ul className="mt-10 space-y-3.5 border-t border-white/20 pt-7 text-sm font-medium text-white">
              {benefits.map((benefit) => (
                <li key={benefit} className="flex items-center gap-3">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-blue-600 text-white ring-1 ring-white/30">
                    <svg
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      className="h-3.5 w-3.5"
                      aria-hidden="true"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </span>
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          )}
        </aside>

        {/* Right Form Panel (Original layout preserved) */}
        <main className="flex flex-col justify-center px-6 py-10 sm:px-12 lg:col-span-7 lg:px-16 xl:px-24">
          <div className="mx-auto w-full max-w-lg">{children}</div>
        </main>
      </div>
    </div>
  );
}