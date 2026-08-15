import { useState, useMemo, useCallback } from 'react';
import './SettingsForm.css';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const initialValues = {
  fullName: '',
  email: '',
  theme: '',
  language: 'en',
  emailNotifications: true,
  pushNotifications: false,
  quietHours: false,
  quietHoursStart: '21:00',
  quietHoursEnd: '07:00',
  largerText: false,
  highContrast: false,
  reducedMotion: false,
};

function validateField(name, value) {
  switch (name) {
    case 'fullName':
      return value.trim() === '' ? 'Full name is required' : '';

    case 'email':
      if (value.trim() === '') return 'Email address is required';

      if (!EMAIL_REGEX.test(value.trim())) {
        return 'Please enter a valid email address';
      }

      return '';

    case 'theme':
      return value === '' ? 'Please select a theme' : '';

    default:
      return '';
  }
}

function validateAll(values) {
  return {
    fullName: validateField('fullName', values.fullName),
    email: validateField('email', values.email),
    theme: validateField('theme', values.theme),
  };
}

export default function SettingsForm({ onSettingsChange }) {
  const [values, setValues] = useState(initialValues);
  const [touched, setTouched] = useState({});
  const [errors, setErrors] = useState({});
  const [saveSuccess, setSaveSuccess] = useState(false);

  const isFormValid = useMemo(() => {
    const allErrors = validateAll(values);

    return Object.values(allErrors).every((error) => error === '');
  }, [values]);

  const updateValues = useCallback(
    (nextValues) => {
      setValues(nextValues);

      if (typeof onSettingsChange === 'function') {
        onSettingsChange(nextValues);
      }
    },
    [onSettingsChange]
  );

  const handleChange = useCallback(
    (event) => {
      const { name, type, value, checked } = event.target;

      const nextValue = type === 'checkbox' ? checked : value;

      setValues((previousValues) => {
        const nextValues = {
          ...previousValues,
          [name]: nextValue,
        };

        if (typeof onSettingsChange === 'function') {
          onSettingsChange(nextValues);
        }

        return nextValues;
      });

      setSaveSuccess(false);

      if (touched[name]) {
        setErrors((previousErrors) => ({
          ...previousErrors,
          [name]: validateField(name, nextValue),
        }));
      }
    },
    [onSettingsChange, touched]
  );

  const handleBlur = useCallback((event) => {
    const { name, value } = event.target;

    setTouched((previousTouched) => ({
      ...previousTouched,
      [name]: true,
    }));

    setErrors((previousErrors) => ({
      ...previousErrors,
      [name]: validateField(name, value),
    }));
  }, []);

  const handleSubmit = useCallback(
    (event) => {
      event.preventDefault();

      const allErrors = validateAll(values);

      setErrors(allErrors);

      setTouched({
        fullName: true,
        email: true,
        theme: true,
      });

      const valid = Object.values(allErrors).every(
        (error) => error === ''
      );

      if (valid) {
        setSaveSuccess(true);

        if (typeof onSettingsChange === 'function') {
          onSettingsChange(values);
        }
      } else {
        setSaveSuccess(false);
      }
    },
    [onSettingsChange, values]
  );

  const handleReset = useCallback(() => {
    updateValues(initialValues);
    setTouched({});
    setErrors({});
    setSaveSuccess(false);
  }, [updateValues]);

  return (
    <form
      className="settings-form"
      onSubmit={handleSubmit}
      noValidate
      aria-labelledby="settings-title"
    >
      <div className="settings-form__header">
        <h2 id="settings-title" className="settings-form__title">
          Settings
        </h2>

        <p className="settings-form__description">
          Personalize your experience, notifications, and accessibility
          preferences.
        </p>
      </div>

      <fieldset className="settings-form__section">
        <legend className="settings-form__section-title">
          Profile
        </legend>

        <div className="settings-form__field">
          <label htmlFor="fullName">
            Full Name{' '}
            <span
              className="settings-form__required"
              aria-hidden="true"
            >
              *
            </span>
          </label>

          <input
            id="fullName"
            name="fullName"
            type="text"
            autoComplete="name"
            value={values.fullName}
            onChange={handleChange}
            onBlur={handleBlur}
            aria-invalid={Boolean(errors.fullName)}
            aria-describedby={
              errors.fullName ? 'fullName-error' : undefined
            }
            className={
              errors.fullName
                ? 'settings-form__input settings-form__input--error'
                : 'settings-form__input'
            }
          />

          {errors.fullName && (
            <p
              id="fullName-error"
              className="settings-form__error"
              role="alert"
            >
              {errors.fullName}
            </p>
          )}
        </div>

        <div className="settings-form__field">
          <label htmlFor="email">
            Email Address{' '}
            <span
              className="settings-form__required"
              aria-hidden="true"
            >
              *
            </span>
          </label>

          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={handleChange}
            onBlur={handleBlur}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={
              errors.email ? 'email-error' : undefined
            }
            className={
              errors.email
                ? 'settings-form__input settings-form__input--error'
                : 'settings-form__input'
            }
          />

          {errors.email && (
            <p
              id="email-error"
              className="settings-form__error"
              role="alert"
            >
              {errors.email}
            </p>
          )}
        </div>
      </fieldset>

      <fieldset className="settings-form__section">
        <legend className="settings-form__section-title">
          Appearance
        </legend>

        <div className="settings-form__field">
          <label htmlFor="theme">
            Theme{' '}
            <span
              className="settings-form__required"
              aria-hidden="true"
            >
              *
            </span>
          </label>

          <select
            id="theme"
            name="theme"
            value={values.theme}
            onChange={handleChange}
            onBlur={handleBlur}
            aria-invalid={Boolean(errors.theme)}
            aria-describedby={
              errors.theme ? 'theme-error' : undefined
            }
            className={
              errors.theme
                ? 'settings-form__input settings-form__input--error'
                : 'settings-form__input'
            }
          >
            <option value="">Select a theme</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
            <option value="system">System preference</option>
          </select>

          {errors.theme && (
            <p
              id="theme-error"
              className="settings-form__error"
              role="alert"
            >
              {errors.theme}
            </p>
          )}
        </div>

        <div className="settings-form__field">
          <label htmlFor="language">Language</label>

          <select
            id="language"
            name="language"
            value={values.language}
            onChange={handleChange}
            className="settings-form__input"
          >
            <option value="en">English</option>
            <option value="hi">Hindi</option>
            <option value="kn">Kannada</option>
          </select>
        </div>
      </fieldset>

      <fieldset className="settings-form__section">
        <legend className="settings-form__section-title">
          Notifications
        </legend>

        <div className="settings-form__checkbox">
          <input
            id="emailNotifications"
            name="emailNotifications"
            type="checkbox"
            checked={values.emailNotifications}
            onChange={handleChange}
          />

          <label htmlFor="emailNotifications">
            <span>Email notifications</span>
            <small>Receive important updates by email.</small>
          </label>
        </div>

        <div className="settings-form__checkbox">
          <input
            id="pushNotifications"
            name="pushNotifications"
            type="checkbox"
            checked={values.pushNotifications}
            onChange={handleChange}
          />

          <label htmlFor="pushNotifications">
            <span>Push notifications</span>
            <small>Receive notifications directly on your device.</small>
          </label>
        </div>

        <div className="settings-form__checkbox">
          <input
            id="quietHours"
            name="quietHours"
            type="checkbox"
            checked={values.quietHours}
            onChange={handleChange}
          />

          <label htmlFor="quietHours">
            <span>Quiet hours</span>
            <small>
              Reduce notifications during your preferred quiet period.
            </small>
          </label>
        </div>

        {values.quietHours && (
          <div className="settings-form__time-grid">
            <div className="settings-form__field">
              <label htmlFor="quietHoursStart">Start time</label>

              <input
                id="quietHoursStart"
                name="quietHoursStart"
                type="time"
                value={values.quietHoursStart}
                onChange={handleChange}
                className="settings-form__input"
              />
            </div>

            <div className="settings-form__field">
              <label htmlFor="quietHoursEnd">End time</label>

              <input
                id="quietHoursEnd"
                name="quietHoursEnd"
                type="time"
                value={values.quietHoursEnd}
                onChange={handleChange}
                className="settings-form__input"
              />
            </div>
          </div>
        )}
      </fieldset>

      <fieldset className="settings-form__section">
        <legend className="settings-form__section-title">
          Accessibility
        </legend>

        <div className="settings-form__checkbox">
          <input
            id="largerText"
            name="largerText"
            type="checkbox"
            checked={values.largerText}
            onChange={handleChange}
          />

          <label htmlFor="largerText">
            <span>Larger text</span>
            <small>Increase text size for easier reading.</small>
          </label>
        </div>

        <div className="settings-form__checkbox">
          <input
            id="highContrast"
            name="highContrast"
            type="checkbox"
            checked={values.highContrast}
            onChange={handleChange}
          />

          <label htmlFor="highContrast">
            <span>High contrast</span>
            <small>Increase contrast between text and backgrounds.</small>
          </label>
        </div>

        <div className="settings-form__checkbox">
          <input
            id="reducedMotion"
            name="reducedMotion"
            type="checkbox"
            checked={values.reducedMotion}
            onChange={handleChange}
          />

          <label htmlFor="reducedMotion">
            <span>Reduce motion</span>
            <small>Minimize animations and visual movement.</small>
          </label>
        </div>
      </fieldset>

      <div className="settings-form__actions">
        <button
          type="submit"
          className="settings-form__save"
          disabled={!isFormValid}
        >
          Save Settings
        </button>

        <button
          type="button"
          className="settings-form__reset"
          onClick={handleReset}
        >
          Reset
        </button>
      </div>

      {saveSuccess && (
        <p
          className="settings-form__success"
          role="status"
          aria-live="polite"
        >
          Settings saved successfully!
        </p>
      )}
    </form>
  );
}