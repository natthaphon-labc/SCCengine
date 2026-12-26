export default function BrandLogo() {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <img
        src="/favicon.svg"
        alt="Golf Ball"
        className="w-8 h-8 drop-shadow-sm object-contain shrink-0"
      />
      <div className="flex flex-col leading-tight">
        <span className="font-black text-gray-900 tracking-tight text-base font-sans flex items-center gap-1">
          SCC <span className="text-[#4B89F3] font-semibold">engine</span>
        </span>
        <span className="text-[9px] font-medium tracking-wider uppercase text-gray-400">
          Siam Country Club
        </span>
      </div>
    </div>
  );
}
