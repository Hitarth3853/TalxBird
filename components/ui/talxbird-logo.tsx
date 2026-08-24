import React from "react"

interface LogoProps {
  className?: string
  iconSize?: string
  textSize?: string
  variant?: "light" | "dark" | "gradient"
}

export function TalxBirdIcon({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="birdGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6C47FF" />
          <stop offset="100%" stopColor="#3D8BFF" />
        </linearGradient>
      </defs>
      {/* Sleek minimalist flying bird whose abstract shape forms the letter "T" */}
      {/* The top bar of wings forms the T-cross, the vertical body forms the stem */}
      <path
        d="M 4,8 C 10,8 14,9.5 16,13 C 18,9.5 22,8 28,8 C 25,12 21,18 18.5,19.5 L 18.5,27 C 18.5,28 17.5,28.5 16,28.5 C 14.5,28.5 13.5,28 13.5,27 L 13.5,19.5 C 11,18 7,12 4,8 Z"
        fill="url(#birdGradient)"
      />
      {/* Symmetrical white accents on the wings */}
      <path
        d="M 8,11 C 11,11.5 13.5,13.5 15,15.5"
        stroke="white"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.35"
      />
      <path
        d="M 24,11 C 21,11.5 18.5,13.5 17,15.5"
        stroke="white"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.35"
      />
      {/* Subtle inner geometric T shape highlight */}
      <path
        d="M 16,13.5 L 16,18 M 14,15.5 L 18,15.5"
        stroke="white"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.9"
      />
    </svg>
  )
}

export function TalxBirdLogo({ 
  className = "flex items-center gap-2 group", 
  iconSize = "h-8 w-8",
  textSize = "text-xl",
  variant = "gradient"
}: LogoProps) {
  
  // Resolve wordmark text styling based on theme variance
  let textClass = "font-extrabold tracking-tight font-sans transition-all duration-300 group-hover:scale-[1.02]"
  
  if (variant === "gradient") {
    textClass += " bg-gradient-to-r from-[#6C47FF] to-[#3D8BFF] bg-clip-text text-transparent"
  } else if (variant === "light") {
    textClass += " text-white"
  } else {
    textClass += " text-slate-900"
  }

  return (
    <div className={className}>
      <div className="transition-transform duration-300 group-hover:scale-110 shrink-0">
        <TalxBirdIcon className={iconSize} />
      </div>
      <span className={`${textSize} ${textClass}`}>
        {variant === "gradient" ? (
          "TalxBird"
        ) : (
          <>
            <span className={variant === "light" ? "text-white" : "text-slate-900"}>Talx</span>
            <span className="bg-gradient-to-r from-[#6C47FF] to-[#3D8BFF] bg-clip-text text-transparent">Bird</span>
          </>
        )}
      </span>
    </div>
  )
}
