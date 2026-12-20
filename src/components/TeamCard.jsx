import InventorCard from "./InventorCard";

export default function TeamCard({ team }) {
    return (
        <div className={`team-card`}>

            {team.inventors.map(inventor => (
                <InventorCard
                    key={inventor.name}
                    inventor={inventor}
                    team={team.color}
                />
            ))}

        </div>
    );
}