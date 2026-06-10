export default function BottomDropdown({
  value,
  options = [],
  onChange,
  className = "",
  ariaLabel = "Select option",
}) {
  return (
    <select
      aria-label={ariaLabel}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={className}
    >
      {options.map((option) => (
        <option key={option} value={option}>{option}</option>
      ))}
    </select>
  );
}
