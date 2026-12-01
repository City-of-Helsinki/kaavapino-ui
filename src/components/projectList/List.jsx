import React, { Component } from 'react'
import { connect } from 'react-redux'
import {
  increaseAmountOfProjectsToShow,
  sortProjects,
  setAmountOfProjectsToIncrease
} from '../../actions/projectActions'
import { phasesSelector } from '../../selectors/phaseSelector'
import {
  loadingProjectsSelector,
  pollingProjectsSelector,
  amountOfProjectsToIncreaseSelector,
  projectListDeadlinesSelector,
  loadingProjectListDeadlinesSelector
} from '../../selectors/projectSelector'
import ListHeader from './ListHeader.jsx'
import ListItem from './ListItem.jsx'
import projectUtils from '../../utils/projectUtils'
import { Table, LoadingSpinner } from 'hds-react'
import { withTranslation } from 'react-i18next';
import { truncate } from 'lodash'
import { Link } from 'react-router-dom'
import { Popup } from 'semantic-ui-react'
import ProjectTimeline from '../ProjectTimeline/ProjectTimeline'
import Status from '../common/Status'
import PropTypes from 'prop-types'

class List extends Component {
  constructor(props) {
    super(props)

    this.state = {
      sort: 5,
      dir: 1,
      projectTab: 'own',
      name:'',
      dirname:'desc'
    }
  }

  setSort = (type,name) => {
    const { dir } = this.state
    const newSort = type
    const newDir = dir === 0 ? 1 : 0
    this.setState(prevState => ({
      ...prevState,
      sort: newSort,
      dir: newDir,
      name,
      dirname:type
    }))
    this.props.sortField(name,dir)
    this.props.sortProjects({ sort: newSort, dir: newDir })
  }

  static getDerivedStateFromProps(nextProps, prevState) {
    const { newProjectTab } = nextProps
    const { projectTab } = prevState
    if (newProjectTab && newProjectTab !== projectTab) {
      return {
        projectTab: newProjectTab
      }
    } else {
      return null
    }
  }

  headerItems = [
    {key:this.props.t('projects.table.name'),headerName:this.props.t('projects.table.name'),isSortable: true},
    {key:this.props.t('projects.table.project'),headerName:this.props.t('projects.table.project'),isSortable: true},
    {key:this.props.t('projects.table.pino-number'),headerName:this.props.t('projects.table.pino-number'),isSortable: true,sortIconType: 'other'},
    {key:this.props.t('projects.table.size'),headerName:this.props.t('projects.table.size'),isSortable: true},
    {key:this.props.t('projects.table.responsible'),headerName:this.props.t('projects.table.responsible'),isSortable: true},
    {key:this.props.t('projects.table.phase'),headerName:this.props.t('projects.table.phase'),isSortable: true},
    {key:this.props.t('projects.table.modified'),headerName:this.props.t('projects.table.modified'),isSortable: true,sortIconType: 'other'}
  ]
  headerItemsMobile = [
    this.props.t('projects.table.name'),
    this.props.t('projects.table.project'),
    this.props.t('projects.table.pino-number'),
    this.props.t('projects.table.size'),
    this.props.t('projects.table.responsible'),
    this.props.t('projects.table.phase'),
    this.props.t('projects.table.modified')
  ]

  render() {
    const { sort, dir } = this.state
    const {
      loadingProjects,
      phases,
      projectSubtypes,
      users,
      searchOpen,
      toggleSearch,
      isExpert,
      modifyProject,
      sortField,
      listDeadlines,
      loadingListDeadlines
    } = this.props

    const items = this.props.items

    const projects = []
    const rows = []

    items.forEach(
      (
        { attribute_data, name, id, user, subtype, phase, pino_number, onhold, modified_at }
      ) => {
        const deadlines = listDeadlines?.[id]?.deadlines
        const loadingDeadlines = !deadlines && !!loadingListDeadlines
        const listItem = {
          name,
          projectId: attribute_data['hankenumero'] || '-',
          id,
          pino_number,
          subtype: projectUtils.formatSubtype(subtype, projectSubtypes),
          user: projectUtils.formatUsersName(users.find(u => u.id === user)),
          ...projectUtils.formatPhase(phase, phases),
          modified_at: projectUtils.formatDate(modified_at)
        }
        //Mobile
        projects.push(
          <ListItem
            key={`${id}-${pino_number}`}
            modifyProject={modifyProject}
            item={listItem}
            showGraph={this.props.showGraph}
            phases={phases}
            isExpert={isExpert}
            deadlines={deadlines}
            loadingDeadlines={loadingDeadlines}
            onhold={onhold}
            attribute_data={attribute_data}
          />
        )
        
        //Desktop
        const nameField = this.props.t('projects.table.name');
        const projecField = this.props.t('projects.table.project');
        const pinoField = this.props.t('projects.table.pino-number');
        const sizeField = this.props.t('projects.table.size');
        const responsibleField = this.props.t('projects.table.responsible');
        const phaseField = this.props.t('projects.table.phase');
        const modifiedField = this.props.t('projects.table.modified');

        const rowObject = {}
        rowObject[nameField] = <Link to={`/projects/${listItem.id}`}>{truncate(listItem.name, { length: 30 })}</Link>
        rowObject[projecField] = listItem.projectId
        rowObject[pinoField] = listItem.pino_number
        rowObject[sizeField] = listItem.subtype
        rowObject[responsibleField] = <Popup trigger={<span>{listItem.user}</span>} on="hover" content={listItem.user}/>
        rowObject[phaseField] = <span className='project-status-container'><Status color={listItem.phaseColor} /> <span className='project-status-text'>{listItem.phaseName}</span></span>
        rowObject[modifiedField] = listItem.modified_at

        rowObject.pino_number = listItem.pino_number

        for (const [key, val] of Object.entries(rowObject)) {
          rowObject[key] = {index: rows.length, value: val}
        }
        rowObject.id = String(listItem.id)
        rows.push(rowObject)
        const rowObject2 = {}
        
        rowObject2[nameField] = this.props.showGraph && (
          <span className="project-list-item-graph"> 
            {loadingDeadlines ? (
              <LoadingSpinner small className="timeline-loader" theme={{ '--spinner-color': '#0000BF' }} />
            ) : (
              <ProjectTimeline deadlines={deadlines} projectView={true} onhold={onhold} attribute_data={attribute_data}/>
            )}
          </span>
        )
        rowObject2.pino_number = `${listItem.pino_number}-graph`
        for (const [key, val] of Object.entries(rowObject2)) {
          rowObject2[key] = {index: rows.length, value: val}
        }
        for (const key of Object.keys(rowObject)) {
          if (!(key in rowObject2)) {
            rowObject2[key] = {index: rows.length, value: null}
          }
        }
        rowObject2.id = `${listItem.id}-graph`
        rows.push(rowObject2)
      }
    )

    // Workaround to prevent default HDS Table sort; rows are already sorted by backend
    const preventSort = (a, b) => {
      if(this.state.dirname === "asc")
        return a.index - b.index;
      return b.index - a.index;
    }
    this.headerItems.forEach(item => item.customSortCompareFunction = preventSort);
    this.headerItems.forEach(headerItem => headerItem.transform = (item) => {
      return item[headerItem.key].value
    });

    let showGraphStyle = this.props.showGraph ? "project-list showGraph" : "project-list"
    return (
      <>
        <div className={showGraphStyle}>
          <Table
            style={ {container: {scrollMarginTop: '100px'}} }
            ariaLabelSortButtonUnset="Not sorted"
            ariaLabelSortButtonAscending="Sorted in ascending order"
            ariaLabelSortButtonDescending="Sorted in descending order"
            indexKey="id"
            renderIndexCol={false}
            cols={this.headerItems}
            rows={rows}
            initialSortingColumnKey={this.props.t('projects.table.modified')}
            initialSortingOrder={'desc'}
            onSort={(order, colKey, handleSort) => {
                this.setSort(order,colKey)
                handleSort(order,colKey)
            }}
          />
          {loadingProjects && <LoadingSpinner className="loader-icon" style={{marginTop:'var(--spacing-l)'}} position="center" theme={{ '--spinner-color': '#0000BF' }} />}
          {!loadingProjects && items.length === 0 && <span className="empty-list-info">Ei projekteja!</span>}
        </div>
        <div className="project-list-mobile">
          {items.length > 0 && (
            <ListHeader
              toggleSearch={toggleSearch}
              searchOpen={searchOpen}
              items={this.headerItemsMobile}
              selected={sort}
              dir={dir}
              sort={this.setSort}
              sortField={sortField}
            />
          )} 
          {projects.length !== 0 && projects} 
          {loadingProjects && <LoadingSpinner className="loader-icon" style={{marginTop:'var(--spacing-l)'}} position="center" theme={{ '--spinner-color': '#0000BF' }} />}
          {!loadingProjects && items.length === 0 && <span className="empty-list-info">Ei projekteja!</span>}
      </div>
    </>
    )
  }
}

const mapDispatchToProps = {
  increaseAmountOfProjectsToShow,
  sortProjects,
  setAmountOfProjectsToIncrease
}

const mapStateToProps = state => ({
  phases: phasesSelector(state),
  loadingProjects: loadingProjectsSelector(state),
  pollingProjects: pollingProjectsSelector(state),
  amountOfProjectsToIncrease: amountOfProjectsToIncreaseSelector(state),
  listDeadlines: projectListDeadlinesSelector(state),
  loadingListDeadlines: loadingProjectListDeadlinesSelector(state)
})

List.propTypes = {
  sortField: PropTypes.func,
  sortProjects: PropTypes.func,
  modifyProject: PropTypes.func,
  showGraph: PropTypes.bool,
  items: PropTypes.array,
  users: PropTypes.array,
  projectSubtypes: PropTypes.array,
  isExpert: PropTypes.bool,
  t: PropTypes.func,
  newProjectTab: PropTypes.string,
  loadingProjects: PropTypes.bool,
  listDeadlines: PropTypes.object,
  loadingListDeadlines: PropTypes.bool,
  phases: PropTypes.array,
  searchOpen: PropTypes.bool,
  toggleSearch: PropTypes.func
}

export default connect(mapStateToProps, mapDispatchToProps)(withTranslation()(List))
