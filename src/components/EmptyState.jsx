import { MdCheckroom } from "react-icons/md";

function EmptyState({ message }) {
    return(
        <div className="emptyState">
            <MdCheckroom/>
            <p>{message}</p>
        </div>
    )
}

export default EmptyState