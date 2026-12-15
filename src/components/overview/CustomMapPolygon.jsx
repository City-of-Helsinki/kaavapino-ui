import React from 'react'
import { Polygon, Popup } from 'react-leaflet'
import { Button } from 'hds-react'
import { useTranslation } from 'react-i18next'
import { withRouter } from 'react-router-dom'
import PropTypes from 'prop-types'

const CustomMapPolygon = ({
  positions,
  children,
  project,
  isPrivileged,
  history,
  color
}) => {
  const { t } = useTranslation()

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
  const renderPopupValue = () => {
    if (!project) {
      return null
    }

    return (
      <div className="map-polygon-tooltip">
        <div className="map-polygon-tooltip__row">
          <div className="map-polygon-tooltip__column">{project.pino_number}</div>
        </div>
        <div className="map-polygon-tooltip__row">
          <div className="map-polygon-tooltip__column map-polygon-tooltip__header">
            {project.name}
          </div>
        </div>
        <div className="map-polygon-tooltip__row">
          <div className="map-polygon-tooltip__column">
            {t('floor-area.tooltip.phase')}
          </div>
          <div className="map-polygon-tooltip__column map-polygon-tooltip__column--right">
            <span
              style={{ backgroundColor: project.phase?.color_code }}
              className="map-polygon-tooltip__phase-dot"
            ></span>
            <span className="map-polygon-tooltip__value">
              {project.phase?.name}
            </span>
          </div>
        </div>
        <div className="map-polygon-tooltip__row">
          <div className="map-polygon-tooltip__column">
            {t('floor-area.tooltip.process-size')}
          </div>
          <div className="map-polygon-tooltip__column map-polygon-tooltip__column--right map-polygon-tooltip__value">
            {project.subtype?.name}
          </div>
        </div>
        <div className="map-polygon-tooltip__row">
          <div className="map-polygon-tooltip__column">
            {t('floor-area.tooltip.responsible-person')}
          </div>
          <div className="map-polygon-tooltip__column map-polygon-tooltip__column--right map-polygon-tooltip__value">
            {project.user_name}
          </div>
        </div>
        <div className="map-polygon-tooltip__row">
          <div className="map-polygon-tooltip__column map-polygon-tooltip__button-area">
            <Button
              onClick={() => goToProjectCard(project.pk)}
              className="map-polygon-tooltip__button"
              variant="supplementary"
            >
              {t('floor-area.tooltip.show-project-card')}
            </Button>
          </div>
          <div className="map-polygon-tooltip__column map-polygon-tooltip__column--right map-polygon-tooltip__button-area">
            {isPrivileged && (
              <Button
                onClick={() => goToProjectEdit(project.pk)}
                className="map-polygon-tooltip__button"
                variant="supplementary"
              >
                {t('floor-area.tooltip.modify')}
              </Button>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <Polygon color={color} fillColor={color} positions={positions} fillOpacity={0.8}>
      {children}
      <Popup closeButton={false}>{renderPopupValue()}</Popup>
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
