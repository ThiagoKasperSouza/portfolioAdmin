import { Button } from '@/components/atoms/Button'
import { Input, Textarea } from '@/components/atoms/Input'

interface StringListFieldProps {
  label: string
  values: string[]
  onChange: (values: string[]) => void
  placeholder?: string
  multiline?: boolean
  hint?: string
}

export function StringListField({
  label,
  values,
  onChange,
  placeholder,
  multiline = false,
  hint,
}: StringListFieldProps) {
  const update = (index: number, value: string) => {
    const next = [...values]
    next[index] = value
    onChange(next)
  }
  const remove = (index: number) => onChange(values.filter((_, i) => i !== index))

  return (
    <fieldset className="list-field">
      <legend className="form-field__label">{label}</legend>
      {values.map((value, index) => (
        <div className="list-field__row" key={index}>
          {multiline ? (
            <Textarea
              aria-label={`${label} ${index + 1}`}
              value={value}
              rows={2}
              placeholder={placeholder}
              onChange={(event) => update(index, event.target.value)}
            />
          ) : (
            <Input
              aria-label={`${label} ${index + 1}`}
              value={value}
              placeholder={placeholder}
              onChange={(event) => update(index, event.target.value)}
            />
          )}
          <Button
            variant="ghost"
            size="sm"
            aria-label={`Remover ${label} ${index + 1}`}
            onClick={() => remove(index)}
          >
            ✕
          </Button>
        </div>
      ))}
      {values.length === 0 && <p className="list-field__empty">Nenhum item cadastrado.</p>}
      <Button variant="secondary" size="sm" onClick={() => onChange([...values, ''])}>
        + Adicionar {label.toLowerCase().replace(/s$/, '')}
      </Button>
      {hint && <p className="form-field__hint">{hint}</p>}
    </fieldset>
  )
}
