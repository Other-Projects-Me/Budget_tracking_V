import React from 'react'

function FormInput({ id, label, type = 'text', placeholder = '', value, onChange, readOnly = false, disabled = false }) {
  const inputProps = { id, type, placeholder, readOnly, disabled }
  if (onChange) inputProps.onChange = onChange
  if (value !== undefined) inputProps.value = value ?? ''
  return (
    <div className="form-control">
      <label htmlFor={id}>{label}</label>
      <input {...inputProps} />
    </div>
  )
}

export default React.memo(FormInput)
