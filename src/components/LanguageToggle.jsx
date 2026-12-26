export default function LanguageToggle({ lang, onChange }) {
  return (
    <div className="inline-flex items-center rounded-lg border border-gray-200 bg-gray-50 p-0.5 text-[11px] font-semibold">
      <button
        type="button"
        onClick={() => onChange('en')}
        className={`px-2 py-1 rounded-md transition cursor-pointer ${
          lang === 'en' ? 'bg-white text-[#4B89F3] shadow-2xs' : 'text-gray-500 hover:text-gray-800'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => onChange('th')}
        className={`px-2 py-1 rounded-md transition cursor-pointer ${
          lang === 'th' ? 'bg-white text-[#4B89F3] shadow-2xs' : 'text-gray-500 hover:text-gray-800'
        }`}
      >
        TH
      </button>
    </div>
  );
}
