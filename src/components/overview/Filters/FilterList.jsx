import React, { useState, useEffect, useMemo } from 'react'
import PropTypes from 'prop-types'
import DropdownFilter from './DropdownFilter'
import projectUtils from '../../../utils/projectUtils'
import CustomADUserCombobox from '../../input/CustomADUserCombobox'
import './styles.scss'
function FilterList({ filterList, currentFilter, onChange, defaultYear, onUserChange }) {
  const [filters, setFilters] = useState(currentFilter)

  useEffect(() => {
    setFilters(currentFilter)
  }, [currentFilter])

  const formattedOptions = useMemo(() => {
    return filterList?.map(field => {
      let options = field.choices
      if (field.accepts_year) {
        options = projectUtils.generateArrayOfYearsForChart(field.parameter)
      }

      return options.map(option => ({
        key: option.value,
        value: option.value,
        label: option.label,
        parameter: field.parameter
      }))
    })
  }, [filterList, defaultYear])

  const getDefaultValue = field => {
    if (field?.accepts_year) {
      return defaultYear
    }
    return filters?.[field.parameter] ? filters[field.parameter] : null
  }

  const getFiltersList = () => {
    if (!filterList) {
      return null
    }
    return filterList.map((field, index) => {
      if (field.value_type === 'user') {
        return (
          <div className="filters-list__item" key={`${field.name}`}>
            <CustomADUserCombobox
              label={field.name}
              input={{
                onChange: value => {
                  onUserChange(value, field.parameter)
                }
              }}
              multiselect={true}
              placeholder={field.name}
              name={field.name}
            />
          </div>
        )
      }
      return (
        <div className="filters-list__item" key={`${field.name}`}>
          <DropdownFilter
            key={`${field.name}-filter`}
            name={field.name}
            defaultValue={getDefaultValue(field)}
            options={formattedOptions[index]}
            placeholder={field.name}
            onChange={onChange}
            type={field.type}
            multiSelect={!field.accepts_year}
            yearSelect={field.accepts_year}
          />
        </div>
      )
    })
  }

  return (
    <div className="filters-list">
      <div className="filters-list__items">
        {getFiltersList()}
      </div>
    </div>
  )
}

FilterList.propTypes = {
  filterList: PropTypes.array,
  currentFilter: PropTypes.object,
  onChange: PropTypes.func,
  defaultYear: PropTypes.number,
  onUserChange: PropTypes.func
}

export default FilterList
