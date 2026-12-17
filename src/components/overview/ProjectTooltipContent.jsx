import React from 'react'
import PropTypes from 'prop-types'
import { Button } from 'hds-react'
import { useTranslation } from 'react-i18next'

const ProjectTooltipContent = ({
  project,
  isPrivileged,
  onOpenProject,
  onEditProject
}) => {
  const { t } = useTranslation()

  if (!project) return null

  const projectId = project.pk ?? project.id

  return (
    <div className="project-tooltip">
      <div className="project-tooltip__row">
        <div className="project-tooltip__column">{project.pino_number}</div>
      </div>
      <div className="project-tooltip__row">
        <div className="project-tooltip__column project-tooltip__header">
          {project.name}
        </div>
      </div>
      <div className="project-tooltip__row">
        <div className="project-tooltip__column">
          {t('floor-area.tooltip.phase')}
        </div>
        <div className="project-tooltip__column project-tooltip__column--right">
          <span
            style={{ backgroundColor: project.phase?.color_code }}
            className="project-tooltip__phase-dot"
          />
          <span className="project-tooltip__value">{project.phase?.name}</span>
        </div>
      </div>
      <div className="project-tooltip__row">
        <div className="project-tooltip__column">
          {t('floor-area.tooltip.process-size')}
        </div>
        <div className="project-tooltip__column project-tooltip__column--right project-tooltip__value">
          {project.subtype?.name}
        </div>
      </div>
      <div className="project-tooltip__row">
        <div className="project-tooltip__column">
          {t('floor-area.tooltip.responsible-person')}
        </div>
        <div className="project-tooltip__column project-tooltip__column--right project-tooltip__value">
          {project.user_name}
        </div>
      </div>
      <div className="project-tooltip__row">
        <div className="project-tooltip__column project-tooltip__button-area">
          <Button
            onClick={() => onOpenProject(projectId)}
            className="project-tooltip__button"
            variant="supplementary"
          >
            {t('floor-area.tooltip.show-project-card')}
          </Button>
        </div>
        <div className="project-tooltip__column project-tooltip__column--right project-tooltip__button-area">
          {isPrivileged && (
            <Button
              onClick={() => onEditProject(projectId)}
              className="project-tooltip__button"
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

ProjectTooltipContent.propTypes = {
  project: PropTypes.object,
  isPrivileged: PropTypes.bool,
  onOpenProject: PropTypes.func.isRequired,
  onEditProject: PropTypes.func.isRequired
}

export default ProjectTooltipContent
