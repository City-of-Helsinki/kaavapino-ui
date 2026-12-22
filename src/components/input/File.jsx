import React, { Component } from 'react'
import { connect } from 'react-redux'
import { projectFileUpload, projectFileRemove } from '../../actions/projectActions'
import { savingSelector,lastModifiedSelector,formErrorListSelector,connectionErrorFieldsSelector } from '../../selectors/projectSelector'
import { downloadFile } from '../../actions/apiActions'
import { showField } from '../../utils/projectVisibilityUtils'
import { withTranslation } from 'react-i18next'
import { Button, IconDownload, IconCrossCircle, IconUpload } from 'hds-react'
import infoBothDir from '../../assets/icons/Infobothdir.svg'
import PropTypes from 'prop-types'
import NetworkErrorState from './NetworkErrorState.jsx'
import { shouldPassivateField } from '../../hooks/useFieldPassivation'
import { resizeLargeImage } from '../../utils/imageUtils'

const getUploadProgressColor = percent => {
  if (percent === 0) return '#888'
  if (percent < 30) return '#d95c5c'
  if (percent < 40) return '#efbc72'
  if (percent < 60) return '#e6bb48'
  if (percent < 70) return '#ddc928'
  if (percent < 90) return '#b4d95c'
  return '#66da81'
}

const UploadProgress = ({ label, percent }) => {
  const normalizedPercent = Math.min(100, Math.max(0, percent))

  return (
    <div
      className="file-upload-progress"
      style={{ '--file-upload-progress-color': getUploadProgressColor(normalizedPercent) }}
    >
      <progress
        className="file-upload-progress-bar"
        aria-label={label}
        max="100"
        value={normalizedPercent}
      />
      <span
        className="file-upload-progress-value"
        style={{ left: `clamp(2em, ${normalizedPercent}%, 100%)` }}
      >
        {normalizedPercent}%
      </span>
    </div>
  )
}

UploadProgress.propTypes = {
  label: PropTypes.string.isRequired,
  percent: PropTypes.number.isRequired
}

class File extends Component {
  constructor(props) {
    super(props)
    let current = null
    if (props.src) {
      const { src } = props
      const urlParts = src.split('/')
      current = urlParts[urlParts.length - 1]
    }
    this.state = {
      percentCompleted: 0,
      current,
      uploading: false,
      reading: false,
      isThisFieldSaving: false,
      uploadError: null
    }
    this.inputRef = React.createRef()
    if (props.image) {
      this.imageRef = React.createRef()
    }
    if (this.imageRef) {
      this.imageRef.current = {}
    }
  }
  componentDidUpdate(prevProps) {
    if (prevProps.src !== this.props.src && !prevProps.uploading) {
      const { src, image } = this.props
      if (!src) {
        this.inputRef.current.value = ''
        if (image) {
          this.imageRef.current.src = ''
        }
        this.setState({ current: null })
        return
      }
      const urlParts = src.split('/')
      this.setState({ current: urlParts[urlParts.length - 1] })
      if (image && this.imageRef.current) {
        this.imageRef.current.src = src
      }
    }

    // Reset isThisFieldSaving when saving is complete for this field
    const { saving, lastModified, field } = this.props
    const { isThisFieldSaving } = this.state
    if (isThisFieldSaving && (!saving || lastModified !== field.name)) {
      this.setState({ isThisFieldSaving: false })
    }
  }

  componentDidMount() {
    const { src, image } = this.props
    if (src && image) {
      this.imageRef.current.src = src
    }
  }

  handleClick = e => {
    e.preventDefault()
    this.inputRef.current.click()
  }

  reset = () => {
    const {
      projectFileRemove,
      field: { name },
      t
    } = this.props
    const { current } = this.state

    const confirmText = t('file.remove-question', { current: current })
    const confirm = globalThis.confirm(confirmText)
    if (confirm) {
      this.setState({ isThisFieldSaving: true })
      localStorage.setItem("changedValues", name)
      this.inputRef.current.value = ''
      this.setState({ current: null })
      projectFileRemove(name)
    }
  }

  download = () => {
    const { src, field } = this.props
    const { current } = this.state
    this.setState({ isThisFieldSaving: true })
    localStorage.setItem("changedValues", field.name)
    this.props.downloadFile({ src, name: current })
  }

  cancel = () => {
    if (this.cancelToken) {
      this.cancelToken.cancel()
    }
    this.inputRef.current.value = ''
    this.setState({ percentCompleted: 0, uploading: false, reading: false })
  }

  callback = (progressEvent, onCompleted) => {
    let percentCompleted = Math.floor((progressEvent.loaded * 100) / progressEvent.total)
    this.setState({ percentCompleted })
    if (percentCompleted === 100) {
      setTimeout(() => {
        this.setState({ uploading: false })
        onCompleted()
      }, 300)
    }
  }

  onChangeFile = e => {
    const { field, image, projectFileUpload, insideFieldset } = this.props
    const file = this.inputRef.current.files[0]
    if (!file) {
      return
    }
    if (!['image/png', 'image/jpeg'].includes(file.type)) {
      this.inputRef.current.value = ''
      this.setState({ uploadError: this.props.t('file.invalid-image-type') })
      return
    }
    this.setState({ uploadError: null })

    const path = e.target.value.split('\\')
    const onCompleted = () => {
      this.setState({ current: path[path.length - 1], reading: true })
      try {
        const reader = new FileReader()
        if (image) {
          reader.onloadend = () => {
            if (this.imageRef.current) {
              this.imageRef.current.src = reader.result
              this.inputRef.current.value = ''
              this.setState({ reading: false })
            }
          }
        }
        reader.readAsDataURL(file)
      } catch {
        return
      }
    }

    resizeLargeImage(file).then(resizedFile => {
      projectFileUpload({
        attribute: field.name,
        file: resizedFile,
        callback: e => this.callback(e, onCompleted),
        setCancelToken: token => (this.cancelToken = token),
        insideFieldset:insideFieldset
      })
      this.setState({ uploading: true, percentCompleted: 0 })
    })
  }

  render() {
    const { current, uploading, percentCompleted } = this.state
    const { field, image, formValues, t, rollingInfoText, rollingInfo, formErrors, connectionErrorFields } = this.props
    const disabled = field.disabled
    const shouldDisableForErrors = shouldPassivateField(field.name, formErrors, connectionErrorFields)
    const isDisabled = disabled || shouldDisableForErrors
    
    if (!showField(field, formValues)) {
      return null
    }

    let filePreview = (
      <img
        style={{
          display: `${current && image ? 'block' : 'none'}`,
          marginBottom: '10px'
        }}
        className="image-preview"
        ref={this.imageRef}
        aria-label="image"
        alt={current || ''}
      />
    )

    return (
      <div>
        <div className="file-input-container">
          <Button
            disabled={uploading || isDisabled || this.state.isThisFieldSaving}
            iconLeft={<IconUpload />}
            variant="secondary"
            onClick={this.handleClick}
            ref={this.inputButtonRef}
            className="upload-button"
          >
            {uploading && t('file.loading')}
            {this.state.current && !uploading && t('file.change-file')}
            {this.state.current === null && !uploading && t('file.choose-file')}
          </Button>
          <div className="file-action-buttons">
            {!uploading && current && (
              <Button
                iconLeft={<IconDownload />}
                onClick={this.download}
                disabled={isDisabled || this.state.isThisFieldSaving}
                variant="secondary"
                className="download-button"
              >{t('file.preview')} </Button>
            )}
            {!uploading && current && (
              <Button
                iconLeft={<IconCrossCircle />}
                variant="secondary"
                className="remove-button remove"
                disabled={isDisabled || this.state.isThisFieldSaving}
                onClick={this.reset}
              >{t('file.remove')} </Button>
            )}
          </div>
          {uploading && (
            <Button
              variant="supplementary"
              icon="cancel"
              onClick={this.cancel}
              content={t('file.cancel')}
            >{t('file.cancel')}</Button>
          )}
        </div>
        <input
          ref={this.inputRef}
          hidden
          id={field.name}
          multiple
          type="file"
          onChange={this.onChangeFile}
          disabled={isDisabled || this.props.saving}
          accept="image/png, image/jpeg"
        />
        {uploading && (
          <UploadProgress
            label={t('file.loading')}
            percent={percentCompleted}
          />
        )}
        {filePreview}
        {current && (
          <div><b>{t('file.file-name')} </b>{this.state.current}</div>
        )}
        <div className='rolling-text no-padding-left'>
        {rollingInfo ?
          <>
            <img alt='' aria-hidden="true" src={infoBothDir} />
            <span>{rollingInfoText}</span>
          </>
          :
          <>
          </>
        }
        </div>
        <NetworkErrorState fieldName={field.name} validationError={this.state.uploadError} />
      </div>
    )
  }
}

File.propTypes = {
  field: PropTypes.object,
  image: PropTypes.bool,
  projectFileUpload: PropTypes.func,
  t:PropTypes.func,
  insideFieldset:PropTypes.bool,
  src: PropTypes.string,
  formValues: PropTypes.object,
  rollingInfo: PropTypes.bool,
  rollingInfoText: PropTypes.string,
  saving: PropTypes.bool,
  lastModified: PropTypes.oneOfType([PropTypes.string, PropTypes.bool]),
  formErrors: PropTypes.array,
  connectionErrorFields: PropTypes.array,
  uploading: PropTypes.bool,
  downloadFile: PropTypes.func,
  projectFileRemove: PropTypes.func
}

const mapStateToProps = state => ({
	saving: savingSelector(state),
	lastModified: lastModifiedSelector(state),
	formErrors: formErrorListSelector(state) || [],
	connectionErrorFields: connectionErrorFieldsSelector(state) || []
})

const mapDispatchToProps = {
  projectFileUpload,
  projectFileRemove,
  downloadFile
}

export default connect(mapStateToProps, mapDispatchToProps)(withTranslation()(File))
