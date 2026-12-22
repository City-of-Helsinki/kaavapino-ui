import React from 'react'
import { Polygon, Popup } from 'react-leaflet'
import { withRouter } from 'react-router-dom'
import PropTypes from 'prop-types'
import ProjectTooltipContent from './ProjectTooltipContent'

const CustomMapPolygon = ({
  positions,
  children,
  project,
  isPrivileged,
  history,
  color
}) => {
  const goToProjectCard = id => {
    if (history) {
      history.push(`/projects/${id}`)
    }
  }
  const goToProjectEdit = id => {
    if (history) {
      history.push(`/projects/${id}/edit`)
    }
  }

  return (
    <Polygon color={color} fillColor={color} positions={positions} fillOpacity={0.8}>
      {children}
      <Popup closeButton={false}>
        <ProjectTooltipContent
          project={project}
          isPrivileged={isPrivileged}
          onOpenProject={goToProjectCard}
          onEditProject={goToProjectEdit}
        />
      </Popup>
    </Polygon>
  )
}

CustomMapPolygon.propTypes = {
  positions: PropTypes.array.isRequired,
  children: PropTypes.node,
  project: PropTypes.object,
  isPrivileged: PropTypes.bool,
  history: PropTypes.object,
  color: PropTypes.string
}

export default withRouter(CustomMapPolygon)
