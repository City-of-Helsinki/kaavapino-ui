import React from 'react'
import PropTypes from 'prop-types'

import AnchoredPopup from '../common/AnchoredPopup'

const ChartProjectPopup = ({ children, label, trigger }) => (
  <AnchoredPopup
    className="chart-project-popup"
    label={label}
    orientation="vertical"
    trigger={
      <g
        role="button"
        tabIndex="0"
      >
        {trigger}
      </g>
    }
  >
    {children}
  </AnchoredPopup>
)

ChartProjectPopup.propTypes = {
  children: PropTypes.node.isRequired,
  label: PropTypes.string.isRequired,
  trigger: PropTypes.node.isRequired
}

export default ChartProjectPopup
