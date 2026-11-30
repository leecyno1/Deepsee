window.__ModuleLoader__.load({
  id: 'newma-deepsee-dsh',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const panelId = 'newma-deepsee'
    const views = [
      ['/embed/dashboard', '信息总览'],
      ['/embed/news-agg', '新闻舆情'],
      ['/embed/mp-agg', '公众号'],
      ['/embed/folo-agg', '自媒体'],
    ]
    const checking = '正在检查本机服务…'

    function WorkspacePanel() {
      const [status, setStatus] = React.useState('')
      const [port, setPort] = React.useState(null)

      async function checkConnection() {
        setPort(null)
        setStatus(checking)
        try {
          const response = await fetch('/newma-deepsee/health', {
            method: 'POST',
            headers: { 'X-Newma-Connection-Check': '1' },
            cache: 'no-store',
            signal: AbortSignal.timeout(3000),
          })
          if (!response.ok) throw new Error('Service unavailable')
          const { port } = await response.json()
          if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid port')
          setPort(port)
          setStatus('深瞳服务已响应。')
        } catch {
          setStatus('无法连接深瞳。请确认本机服务已启动，再检查连接。')
        }
      }

      const origin = port ? `http://127.0.0.1:${port}` : ''
      return h('section', {
        'aria-labelledby': panelId + '-title',
        style: { padding: '24px', overflow: 'auto', color: 'var(--dsw-alias-label-primary)' },
      },
      h('h1', { id: panelId + '-title' }, '深瞳'),
      h('p', null, '连接本机深瞳服务后，在新标签页打开工作区。'),
      h('button', { type: 'button', onClick: checkConnection, disabled: status === checking }, '检查连接'),
      h('p', { role: 'status' }, status),
      origin && h('nav', { 'aria-label': '深瞳工作区' },
        h('ul', { style: { display: 'grid', gap: '12px', paddingInline: '24px' } },
          views.map(([path, label]) => h('li', { key: path },
            h('a', {
              href: origin + path,
              target: '_blank',
              rel: 'noopener noreferrer',
              style: { color: 'var(--dsw-alias-label-primary)', textDecoration: 'underline' },
            }, label))))))
    }

    function SidebarIcon() {
      return h('span', { 'aria-hidden': true, style: { fontSize: '0.9em' } }, '瞳')
    }

    function apply(ctx) {
      const removeSidebar = ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist', id: panelId, order: 18, label: '深瞳',
      }, SidebarIcon))
      const removePanel = ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main', key: panelId,
      }, WorkspacePanel))

      return () => {
        if (typeof removePanel === 'function') removePanel()
        if (typeof removeSidebar === 'function') removeSidebar()
      }
    }

    const inject = ['slots']
    apply.inject = inject
    return { apply, inject }
  },
})
