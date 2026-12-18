import { Btn, Arrow } from '../components/Ui.jsx';

export default function NotFound() {
  return (
    <div className="page">
      <header className="pagehead">
        <h1 className="h1">This Page Is <em>Not Built</em> Yet.</h1>
        <p className="lead">The address may have changed. Our projects are a good place to start.</p>
        <Btn to="/projects">See all projects <Arrow /></Btn>
      </header>
    </div>
  );
}
