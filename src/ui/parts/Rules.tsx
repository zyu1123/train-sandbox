/** How something works, for whoever has never used it. */
export function Rules({ rules }: { rules: readonly (readonly string[])[] }) {
  return (
    <dl className="rules">
      {rules.map(([name, text]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
  );
}
