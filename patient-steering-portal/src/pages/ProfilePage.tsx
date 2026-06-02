import { useState, type FormEvent } from 'react'
import { useAskAI } from '../hooks/useAskAI'
import { useProfile } from '../context/ProfileContext'
import { useTranslation } from '../lib/i18n'
import { PageHeader } from '../components/ui/PageHeader'
import { StatusBadge } from '../components/ui/StatusBadge'

const RELATIONSHIPS = ['Spouse', 'Child', 'Partner'] as const

export function ProfilePage() {
  const openChatWithPrompt = useAskAI()
  const { profile, employeeMeta, updateProfile, updateAddress, addDependent, removeDependent } =
    useProfile()
  const { t } = useTranslation()

  const [editingPersonal, setEditingPersonal] = useState(false)
  const [editingContact, setEditingContact] = useState(false)
  const [showAddFamily, setShowAddFamily] = useState(false)
  const [savedBanner, setSavedBanner] = useState(false)

  const [personalDraft, setPersonalDraft] = useState({
    firstName: profile.firstName,
    lastName: profile.lastName,
    email: profile.email,
  })
  const [contactDraft, setContactDraft] = useState({
    phone: profile.phone,
    mobile: profile.mobile,
    street: profile.address.street,
    postalCode: profile.address.postalCode,
    city: profile.address.city,
    country: profile.address.country,
  })
  const [familyDraft, setFamilyDraft] = useState({
    firstName: '',
    lastName: profile.lastName,
    relationship: 'Child' as (typeof RELATIONSHIPS)[number],
    dateOfBirth: '',
  })

  const flashSaved = () => {
    setSavedBanner(true)
    window.setTimeout(() => setSavedBanner(false), 2800)
  }

  const startEditPersonal = () => {
    setPersonalDraft({
      firstName: profile.firstName,
      lastName: profile.lastName,
      email: profile.email,
    })
    setEditingPersonal(true)
  }

  const startEditContact = () => {
    setContactDraft({
      phone: profile.phone,
      mobile: profile.mobile,
      street: profile.address.street,
      postalCode: profile.address.postalCode,
      city: profile.address.city,
      country: profile.address.country,
    })
    setEditingContact(true)
  }

  const savePersonal = (e: FormEvent) => {
    e.preventDefault()
    updateProfile(personalDraft)
    setEditingPersonal(false)
    flashSaved()
  }

  const saveContact = (e: FormEvent) => {
    e.preventDefault()
    updateProfile({ phone: contactDraft.phone, mobile: contactDraft.mobile })
    updateAddress({
      street: contactDraft.street,
      postalCode: contactDraft.postalCode,
      city: contactDraft.city,
      country: contactDraft.country,
    })
    setEditingContact(false)
    flashSaved()
  }

  const submitFamily = (e: FormEvent) => {
    e.preventDefault()
    if (!familyDraft.firstName.trim() || !familyDraft.dateOfBirth) return
    addDependent({
      firstName: familyDraft.firstName.trim(),
      lastName: familyDraft.lastName.trim() || profile.lastName,
      relationship: familyDraft.relationship,
      dateOfBirth: familyDraft.dateOfBirth,
    })
    setFamilyDraft({
      firstName: '',
      lastName: profile.lastName,
      relationship: 'Child',
      dateOfBirth: '',
    })
    setShowAddFamily(false)
    flashSaved()
  }

  const initials = `${profile.firstName[0] ?? ''}${profile.lastName[0] ?? ''}`

  return (
    <div className="page profile-page">
      <PageHeader
        badge={t('profile.badge')}
        title={t('profile.title')}
        description={t('profile.description')}
        actions={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => openChatWithPrompt('How do I add a dependent to my coverage?')}
          >
            {t('profile.askAboutEnrollment')}
          </button>
        }
      />

      {savedBanner && (
        <div className="profile-saved-banner" role="status">
          {t('profile.changesSaved')}
        </div>
      )}

      <div className="profile-layout">
        <aside className="profile-summary card">
          <div className="profile-avatar" aria-hidden="true">
            {initials}
          </div>
          <h2 className="profile-summary-name">
            {profile.firstName} {profile.lastName}
          </h2>
          <p className="profile-summary-meta">{employeeMeta.department}</p>
          <p className="profile-summary-meta">{employeeMeta.company}</p>
          <dl className="profile-summary-dl">
            <div>
              <dt>{t('profile.employeeId')}</dt>
              <dd>
                <code>{employeeMeta.employeeId}</code>
              </dd>
            </div>
            <div>
              <dt>{t('profile.hireDate')}</dt>
              <dd>{employeeMeta.hireDate ?? '—'}</dd>
            </div>
            <div>
              <dt>{t('profile.workLocation')}</dt>
              <dd>{employeeMeta.workLocation}</dd>
            </div>
          </dl>
        </aside>

        <div className="profile-main">
          <section className="card profile-section" aria-labelledby="personal-heading">
            <header className="profile-section-header">
              <h2 id="personal-heading" className="card-title">
                {t('profile.personalInfo')}
              </h2>
              {!editingPersonal ? (
                <button type="button" className="btn btn-secondary btn-sm" onClick={startEditPersonal}>
                  {t('profile.edit')}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setEditingPersonal(false)}
                >
                  {t('common.cancel')}
                </button>
              )}
            </header>

            {editingPersonal ? (
              <form className="profile-form" onSubmit={savePersonal}>
                <div className="profile-form-grid">
                  <label className="profile-field">
                    <span>{t('profile.firstName')}</span>
                    <input
                      type="text"
                      required
                      value={personalDraft.firstName}
                      onChange={(e) =>
                        setPersonalDraft((d) => ({ ...d, firstName: e.target.value }))
                      }
                    />
                  </label>
                  <label className="profile-field">
                    <span>{t('profile.lastName')}</span>
                    <input
                      type="text"
                      required
                      value={personalDraft.lastName}
                      onChange={(e) =>
                        setPersonalDraft((d) => ({ ...d, lastName: e.target.value }))
                      }
                    />
                  </label>
                  <label className="profile-field profile-field--full">
                    <span>{t('profile.email')}</span>
                    <input
                      type="email"
                      required
                      value={personalDraft.email}
                      onChange={(e) => setPersonalDraft((d) => ({ ...d, email: e.target.value }))}
                    />
                  </label>
                </div>
                <div className="profile-form-actions">
                  <button type="submit" className="btn btn-primary btn-sm">
                    {t('profile.saveChanges')}
                  </button>
                </div>
              </form>
            ) : (
              <dl className="profile-readonly">
                <div>
                  <dt>{t('profile.firstName')}</dt>
                  <dd>{profile.firstName}</dd>
                </div>
                <div>
                  <dt>{t('profile.lastName')}</dt>
                  <dd>{profile.lastName}</dd>
                </div>
                <div>
                  <dt>{t('profile.email')}</dt>
                  <dd>{profile.email}</dd>
                </div>
              </dl>
            )}
          </section>

          <section className="card profile-section" aria-labelledby="contact-heading">
            <header className="profile-section-header">
              <h2 id="contact-heading" className="card-title">
                {t('profile.contactAddress')}
              </h2>
              {!editingContact ? (
                <button type="button" className="btn btn-secondary btn-sm" onClick={startEditContact}>
                  {t('profile.edit')}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setEditingContact(false)}
                >
                  {t('common.cancel')}
                </button>
              )}
            </header>

            {editingContact ? (
              <form className="profile-form" onSubmit={saveContact}>
                <div className="profile-form-grid">
                  <label className="profile-field">
                    <span>{t('profile.phone')}</span>
                    <input
                      type="tel"
                      value={contactDraft.phone}
                      onChange={(e) => setContactDraft((d) => ({ ...d, phone: e.target.value }))}
                    />
                  </label>
                  <label className="profile-field">
                    <span>{t('profile.mobile')}</span>
                    <input
                      type="tel"
                      value={contactDraft.mobile}
                      onChange={(e) => setContactDraft((d) => ({ ...d, mobile: e.target.value }))}
                    />
                  </label>
                  <label className="profile-field profile-field--full">
                    <span>{t('profile.street')}</span>
                    <input
                      type="text"
                      required
                      value={contactDraft.street}
                      onChange={(e) => setContactDraft((d) => ({ ...d, street: e.target.value }))}
                    />
                  </label>
                  <label className="profile-field">
                    <span>{t('profile.postalCode')}</span>
                    <input
                      type="text"
                      required
                      value={contactDraft.postalCode}
                      onChange={(e) =>
                        setContactDraft((d) => ({ ...d, postalCode: e.target.value }))
                      }
                    />
                  </label>
                  <label className="profile-field">
                    <span>{t('profile.city')}</span>
                    <input
                      type="text"
                      required
                      value={contactDraft.city}
                      onChange={(e) => setContactDraft((d) => ({ ...d, city: e.target.value }))}
                    />
                  </label>
                  <label className="profile-field profile-field--full">
                    <span>{t('profile.country')}</span>
                    <input
                      type="text"
                      required
                      value={contactDraft.country}
                      onChange={(e) => setContactDraft((d) => ({ ...d, country: e.target.value }))}
                    />
                  </label>
                </div>
                <div className="profile-form-actions">
                  <button type="submit" className="btn btn-primary btn-sm">
                    {t('profile.saveChanges')}
                  </button>
                </div>
              </form>
            ) : (
              <dl className="profile-readonly">
                <div>
                  <dt>{t('profile.phone')}</dt>
                  <dd>{profile.phone}</dd>
                </div>
                <div>
                  <dt>{t('profile.mobile')}</dt>
                  <dd>{profile.mobile}</dd>
                </div>
                <div className="profile-field--full">
                  <dt>{t('profile.homeAddress')}</dt>
                  <dd>
                    {profile.address.street}
                    <br />
                    {profile.address.postalCode} {profile.address.city}
                    <br />
                    {profile.address.country}
                  </dd>
                </div>
              </dl>
            )}
          </section>

          <section className="card profile-section" aria-labelledby="family-heading">
            <header className="profile-section-header">
              <h2 id="family-heading" className="card-title">
                {t('profile.familyMembers')}
              </h2>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setShowAddFamily((v) => !v)}
                aria-expanded={showAddFamily}
              >
                {showAddFamily ? t('common.cancel') : t('profile.addFamilyMember')}
              </button>
            </header>

            <p className="profile-section-desc">{t('profile.familyDesc')}</p>

            {showAddFamily && (
              <form className="profile-family-form" onSubmit={submitFamily}>
                <div className="profile-form-grid">
                  <label className="profile-field">
                    <span>{t('profile.firstName')}</span>
                    <input
                      type="text"
                      required
                      value={familyDraft.firstName}
                      onChange={(e) =>
                        setFamilyDraft((d) => ({ ...d, firstName: e.target.value }))
                      }
                    />
                  </label>
                  <label className="profile-field">
                    <span>{t('profile.lastName')}</span>
                    <input
                      type="text"
                      value={familyDraft.lastName}
                      onChange={(e) =>
                        setFamilyDraft((d) => ({ ...d, lastName: e.target.value }))
                      }
                    />
                  </label>
                  <label className="profile-field">
                    <span>{t('common.relationship')}</span>
                    <select
                      value={familyDraft.relationship}
                      onChange={(e) =>
                        setFamilyDraft((d) => ({
                          ...d,
                          relationship: e.target.value as (typeof RELATIONSHIPS)[number],
                        }))
                      }
                    >
                      {RELATIONSHIPS.map((rel) => (
                        <option key={rel} value={rel}>
                          {t(`profile.relationship.${rel}`)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="profile-field">
                    <span>{t('profile.dateOfBirth')}</span>
                    <input
                      type="date"
                      required
                      value={familyDraft.dateOfBirth}
                      onChange={(e) =>
                        setFamilyDraft((d) => ({ ...d, dateOfBirth: e.target.value }))
                      }
                    />
                  </label>
                </div>
                <div className="profile-form-actions">
                  <button type="submit" className="btn btn-primary btn-sm">
                    {t('profile.submitEnrollment')}
                  </button>
                </div>
              </form>
            )}

            {profile.dependents.length === 0 ? (
              <p className="empty-state">{t('profile.noFamilyMembers')}</p>
            ) : (
              <div className="table-wrap">
                <table className="data-table profile-family-table">
                  <caption className="visually-hidden">{t('profile.familyMembers')}</caption>
                  <thead>
                    <tr>
                      <th scope="col">{t('common.name')}</th>
                      <th scope="col">{t('common.relationship')}</th>
                      <th scope="col">{t('profile.dateOfBirth')}</th>
                      <th scope="col">{t('common.status')}</th>
                      <th scope="col">
                        <span className="visually-hidden">{t('profile.actions')}</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {profile.dependents.map((dep) => (
                      <tr key={dep.dependentId}>
                        <td>
                          {dep.firstName} {dep.lastName}
                        </td>
                        <td>{t(`profile.relationship.${dep.relationship}`)}</td>
                        <td>{dep.dateOfBirth || '—'}</td>
                        <td>
                          <StatusBadge status={dep.status} size="sm" />
                        </td>
                        <td className="profile-table-actions">
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => removeDependent(dep.dependentId)}
                          >
                            {t('profile.remove')}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
