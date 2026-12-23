import React from 'react'
import PropTypes from 'prop-types'
import { useTranslation } from 'react-i18next'

function FloorAreaInformation({ fields, hideTitle }) {
  const { t } = useTranslation()

  const renderField = (field, index) => {
    if (field.unit === 'k-m2') {
      return (
        <div className="floor-area-information__item" key={field.label + index}>
          <div>
            {field.label}
            <div className="floor-area-value">{field.value} k-m&sup2;</div>
          </div>
        </div>
      )
    } else {
      return (
        <div className="floor-area-information__item" key={field.label + index}>
          <div className="floor-area-field">
            <div>{field.label}</div>
            <data className="floor-area-value" value={field.value}>
              {field.value} {field.unit}
            </data>
          </div>
        </div>
      )
    }
  }
  const renderFields = () => {
    return (
      <div>
        {!hideTitle && <h2>{t('project.floor-area-title')}</h2>}
        <div className="floor-area-information__items">
          {fields?.map((field, index) => {
              return renderField(field, index)
            })}
        </div>
      </div>
    )
  }
  const fieldsComponent = renderFields()

  return <div className="floor-area-information">{fieldsComponent}</div>
}

FloorAreaInformation.propTypes = {
  fields: PropTypes.array,
  hideTitle: PropTypes.bool
}

export default FloorAreaInformation
