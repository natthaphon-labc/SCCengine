import { Check, ChevronDown } from 'lucide-react';

export default function MultiSelectDropdown({ options, value = [], onChange, placeholder, lang = 'en', showCheckboxes = false, ariaLabel }) {
  const selectedOptions = options.filter((option) => value.includes(option.value));

  const toggleOption = (optionValue) => {
    onChange(
      value.includes(optionValue)
        ? value.filter((selected) => selected !== optionValue)
        : [...value, optionValue]
    );
  };

  return (
    <details className="relative">
      <summary aria-label={ariaLabel} className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-700 hover:border-[#4B89F3]">
        <span className="truncate">
          {selectedOptions.length
            ? selectedOptions.map((option) => option.label).join(', ')
            : placeholder}
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 text-gray-400" />
      </summary>
      <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-52 overflow-y-auto rounded-xl border border-gray-200 bg-white p-1 shadow-xl">
        {options.length ? (
          options.map((option) => {
            const selected = value.includes(option.value);
            return (
              <button
                key={option.value}
                type="button"
                role={showCheckboxes ? 'checkbox' : undefined}
                aria-checked={showCheckboxes ? selected : undefined}
                onClick={() => toggleOption(option.value)}
                className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs ${
                  selected ? 'bg-blue-50 text-blue-800' : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                {showCheckboxes && <span aria-hidden="true" className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${selected ? 'border-blue-600 bg-blue-600 text-white' : 'border-gray-300 bg-white'}`}>{selected && <Check className="h-3 w-3" />}</span>}
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{option.label}</span>
                  {option.description && (
                    <span className="block truncate text-[10px] text-gray-400">
                      {option.description}
                    </span>
                  )}
                </span>
                {!showCheckboxes && selected && <Check className="h-3.5 w-3.5 shrink-0 text-[#4B89F3]" />}
              </button>
            );
          })
        ) : (
          <p className="px-3 py-2 text-xs text-gray-400">
            {lang === 'th' ? 'ไม่มีตัวเลือก' : 'No options available'}
          </p>
        )}
      </div>
    </details>
  );
}
